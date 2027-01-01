package com.looply.teste

import android.Manifest
import android.app.Activity
import android.app.AlertDialog
import android.content.ClipData
import android.content.ContentValues
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.provider.OpenableColumns
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ServiceWorkerClient
import android.webkit.ServiceWorkerController
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import kotlin.concurrent.thread

/** Looply Teste: o site em tela cheia, com a câmera, a galeria, o microfone e os arquivos do aparelho. */
class Tela : Activity() {
    private lateinit var raiz: FrameLayout
    private lateinit var web: WebView
    private var cheia: View? = null
    private var arquivos: ValueCallback<Array<Uri>>? = null
    private var tipoCamera: String? = null
    private var fotoUri: Uri? = null
    private var fotoArquivo: File? = null
    private var pedidoWeb: PermissionRequest? = null
    private var pedidoLocal: Pair<String, GeolocationPermissions.Callback>? = null
    private var baixando: File? = null
    private var baixandoSaida: FileOutputStream? = null
    private var recebidos: JSONObject? = null
    private val chegaram = ArrayList<Triple<File, String, String>>()
    private var semRede: AlertDialog? = null
    private var esperaRede: ConnectivityManager.NetworkCallback? = null
    private var topo = 0
    private var base = 0

    override fun onCreate(salvo: Bundle?) {
        super.onCreate(salvo)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        if (Build.VERSION.SDK_INT >= 29) window.isNavigationBarContrastEnforced = false
        raiz = FrameLayout(this)
        raiz.setBackgroundColor(getColor(R.color.tinta))
        setContentView(raiz)
        ViewCompat.setOnApplyWindowInsetsListener(raiz) { _, i ->
            val barras = i.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val teclado = i.getInsets(WindowInsetsCompat.Type.ime()).bottom
            val d = resources.displayMetrics.density
            topo = Math.round(barras.top / d)
            base = if (teclado > 0) 0 else Math.round(barras.bottom / d)
            raiz.setPadding(barras.left, 0, barras.right, teclado)
            margens()
            WindowInsetsCompat.CONSUMED
        }
        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { voltar() }
        }
        // no emulador, a prova automática conversa com a página
        if (Build.FINGERPRINT.contains("sdk") || Build.HARDWARE.contains("ranchu")) WebView.setWebContentsDebuggingEnabled(true)
        criar()
        // arquivos recebidos não passam pelo service worker, mas ele também sabe entregá-los
        ServiceWorkerController.getInstance().setServiceWorkerClient(object : ServiceWorkerClient() {
            override fun shouldInterceptRequest(r: WebResourceRequest) = recebido(r.url)
        })
        if (salvo == null || web.restoreState(salvo) == null) web.loadUrl(destino(intent) ?: INICIO)
        if (salvo == null) chegou(intent)
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        setIntent(i)
        destino(i)?.let { web.loadUrl(it) }
        chegou(i)
    }

    /** Um endereço do próprio Looply aberto de fora. */
    private fun destino(i: Intent?): String? = i?.takeIf { it.action == Intent.ACTION_VIEW }?.dataString?.takeIf { it.startsWith(INICIO) }

    // ---------- conteúdo compartilhado por outros aplicativos ----------
    @Suppress("DEPRECATION")
    private fun chegou(i: Intent?) {
        val varios = i?.action == Intent.ACTION_SEND_MULTIPLE
        if (i == null || (i.action != Intent.ACTION_SEND && !varios)) return
        val uris = LinkedHashSet<Uri>()
        if (varios) i.getParcelableArrayListExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris += it } else i.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)?.let { uris += it }
        i.clipData?.let { c -> for (n in 0 until c.itemCount) c.getItemAt(n).uri?.let { uris += it } }
        val texto = listOfNotNull(i.getStringExtra(Intent.EXTRA_SUBJECT), i.getStringExtra(Intent.EXTRA_TEXT)).distinct().filter { it.isNotBlank() }
            .let { l -> if (l.size == 2 && l[1].contains(l[0])) l[1] else l.joinToString("\n") }
        val tipo = i.type.orEmpty()
        i.action = Intent.ACTION_MAIN // girar a tela ou voltar não repete o recebimento
        thread {
            val pasta = File(cacheDir, "recebido").apply { deleteRecursively(); mkdirs() }
            val lista = JSONArray()
            val novos = ArrayList<Triple<File, String, String>>()
            // só conteúdo de outros aplicativos, nunca arquivos internos do Looply
            for (u in uris.filter { it.scheme == "content" && it.authority != "$packageName.fileprovider" }.take(10)) try {
                var nome = "arquivo"
                contentResolver.query(u, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c -> if (c.moveToFirst()) c.getString(0)?.let { nome = it } }
                val t = contentResolver.getType(u) ?: tipo
                val f = File(pasta, "${novos.size}")
                contentResolver.openInputStream(u)?.use { e -> FileOutputStream(f).use { e.copyTo(it) } }
                if (f.length() > 0) { lista.put(JSONObject().put("n", novos.size).put("nome", nome).put("tipo", t)); novos += Triple(f, nome, t) }
            } catch (_: Exception) {}
            runOnUiThread {
                if (lista.length() == 0 && texto.isBlank()) return@runOnUiThread
                chegaram.clear(); chegaram += novos
                recebidos = JSONObject().put("t", "recebidos").put("texto", texto).put("arquivos", lista)
                web.evaluateJavascript("dispatchEvent(new Event('looply:recebido'))", null)
            }
        }
    }

    private fun recebido(u: Uri): WebResourceResponse? {
        val s = u.toString()
        if (!s.startsWith(INICIO + "__recebido/")) return null
        val x = u.lastPathSegment?.toIntOrNull()?.let { chegaram.getOrNull(it) }
        val c = mapOf("Cache-Control" to "no-store")
        return if (x == null || !x.first.exists()) WebResourceResponse("text/plain", "utf-8", 404, "Nada aqui", c, "".byteInputStream())
        else WebResourceResponse(x.third.ifBlank { "application/octet-stream" }, null, 200, "OK", c + ("Content-Length" to x.first.length().toString()), FileInputStream(x.first))
    }

    @Suppress("SetJavaScriptEnabled")
    private fun criar() {
        web = WebView(this)
        web.setBackgroundColor(Color.TRANSPARENT)
        web.overScrollMode = View.OVER_SCROLL_NEVER
        web.isVerticalScrollBarEnabled = false
        raiz.addView(web, 0, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            textZoom = 100
            setSupportZoom(false)
            userAgentString = "$userAgentString LooplyTeste/${packageManager.getPackageInfo(packageName, 0).versionName}"
        }
        // Só o próprio site fala com o aplicativo; vídeos incorporados não têm acesso.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "LooplyApp", setOf(ORIGEM)) { _, m, _, principal, volta ->
                if (principal) try { recado(JSONObject(m.data ?: "{}"), volta) } catch (e: Exception) { aviso("Não foi possível concluir") }
            }
        }
        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                if (!r.isForMainFrame || r.url.toString().startsWith(INICIO)) return false
                fora(r.url)
                return true
            }
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) = recebido(r.url)
            override fun onPageCommitVisible(v: WebView, u: String) = margens()
            override fun onPageFinished(v: WebView, u: String) { margens(); if (semRede == null) v.visibility = View.VISIBLE }
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
                if (r.isForMainFrame) semConexao()
            }
            override fun onRenderProcessGone(v: WebView, d: RenderProcessGoneDetail): Boolean {
                raiz.removeView(v); v.destroy(); criar(); web.loadUrl(INICIO)
                return true
            }
        }
        web.webChromeClient = Janela()
    }

    private inner class Janela : WebChromeClient() {
        // Foto e Vídeo do Why Now pedem "capture": abre o aplicativo de câmera do aparelho.
        override fun onShowFileChooser(v: WebView, c: ValueCallback<Array<Uri>>, p: FileChooserParams): Boolean {
            arquivos?.onReceiveValue(null)
            arquivos = c
            val aceita = p.acceptTypes.flatMap { it.split(",") }.map { it.trim().substringBefore(";").lowercase() }
            if (p.isCaptureEnabled && p.mode == FileChooserParams.MODE_OPEN) {
                val tipo = if (aceita.any { it.startsWith("video/") } && aceita.none { it.startsWith("image/") }) "video" else "image"
                if (tem(Manifest.permission.CAMERA)) camera(tipo) else {
                    tipoCamera = tipo
                    requestPermissions(arrayOf(Manifest.permission.CAMERA), PEDE_CAMERA)
                }
                return true
            }
            val tipos = aceita.filter { it.contains("/") }.distinct().toTypedArray()
            val varios = p.mode == FileChooserParams.MODE_OPEN_MULTIPLE
            val escolher = Intent(Intent.ACTION_GET_CONTENT).apply {
                addCategory(Intent.CATEGORY_OPENABLE)
                type = if (tipos.size == 1) tipos[0] else "*/*"
                if (tipos.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, tipos)
                putExtra(Intent.EXTRA_ALLOW_MULTIPLE, varios)
            }
            val fotos = tipos.isNotEmpty() && tipos.all { it.startsWith("image/") || it.startsWith("video/") }
            val opcoes = mutableListOf<Intent>()
            if (fotos && Build.VERSION.SDK_INT >= 33) opcoes += Intent(MediaStore.ACTION_PICK_IMAGES).apply {
                if (tipos.size == 1) type = tipos[0]
                if (varios) putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX, 20)
            }
            opcoes += escolher
            for (i in opcoes) try { startActivityForResult(i, VOLTA_ARQUIVO); return true } catch (_: Exception) {}
            entregar(null)
            aviso("Nenhum aplicativo para escolher arquivos")
            return true
        }

        override fun onPermissionRequest(r: PermissionRequest) = runOnUiThread {
            val falta = r.resources.mapNotNull {
                when (it) {
                    PermissionRequest.RESOURCE_VIDEO_CAPTURE -> Manifest.permission.CAMERA
                    PermissionRequest.RESOURCE_AUDIO_CAPTURE -> Manifest.permission.RECORD_AUDIO
                    else -> null
                }
            }
            if (r.origin.toString().trimEnd('/') != ORIGEM || falta.size != r.resources.size) r.deny()
            else if (falta.all { tem(it) }) r.grant(r.resources)
            else { pedidoWeb?.deny(); pedidoWeb = r; requestPermissions(falta.toTypedArray(), PEDE_WEB) }
        }

        override fun onGeolocationPermissionsShowPrompt(o: String, c: GeolocationPermissions.Callback) {
            if (o.trimEnd('/') != ORIGEM) return c.invoke(o, false, false)
            if (tem(Manifest.permission.ACCESS_FINE_LOCATION) || tem(Manifest.permission.ACCESS_COARSE_LOCATION)) return c.invoke(o, true, false)
            pedidoLocal = o to c
            requestPermissions(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION), PEDE_LOCAL)
        }

        override fun onShowCustomView(v: View, c: CustomViewCallback) {
            onHideCustomView(); cheia = v; v.setBackgroundColor(Color.BLACK); raiz.addView(v)
        }
        override fun onHideCustomView() { cheia?.let { raiz.removeView(it) }; cheia = null }
    }

    // ---------- câmera do aparelho, em resolução cheia ----------
    private fun camera(tipo: String) {
        val video = tipo == "video"
        try {
            val pasta = File(cacheDir, "why-now-camera").apply { mkdirs() }
            pasta.listFiles()?.filter { it.lastModified() < System.currentTimeMillis() - 86_400_000 }?.forEach { it.delete() }
            val f = File.createTempFile("why_now_", if (video) ".mp4" else ".jpg", pasta)
            val u = FileProvider.getUriForFile(this, "$packageName.fileprovider", f)
            val i = Intent(if (video) MediaStore.ACTION_VIDEO_CAPTURE else MediaStore.ACTION_IMAGE_CAPTURE).apply {
                putExtra(MediaStore.EXTRA_OUTPUT, u)
                if (video) putExtra(MediaStore.EXTRA_DURATION_LIMIT, 90)
                clipData = ClipData.newUri(contentResolver, "Why Now", u)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
            }
            fotoArquivo = f
            fotoUri = u
            startActivityForResult(i, VOLTA_ARQUIVO)
        } catch (e: Exception) {
            fotoArquivo?.delete(); fotoArquivo = null; fotoUri = null
            entregar(null)
            aviso("Não foi possível abrir a câmera")
        }
    }

    private fun entregar(u: Array<Uri>?) { arquivos?.onReceiveValue(u); arquivos = null }

    @Deprecated("Usado para funcionar em todas as versões do Android")
    override fun onActivityResult(pedido: Int, resultado: Int, dados: Intent?) {
        super.onActivityResult(pedido, resultado, dados)
        if (pedido != VOLTA_ARQUIVO) return
        val u = fotoUri
        val f = fotoArquivo
        fotoUri = null
        fotoArquivo = null
        if (u != null && f != null) {
            if (resultado == RESULT_OK && f.length() > 0) return entregar(arrayOf(u))
            f.delete()
        }
        if (resultado != RESULT_OK || dados == null) return entregar(null)
        val l = linkedSetOf<Uri>()
        dados.data?.let { l += it }
        dados.clipData?.let { c -> for (n in 0 until c.itemCount) c.getItemAt(n).uri?.let { l += it } }
        entregar(l.toTypedArray().takeIf { it.isNotEmpty() })
    }

    override fun onRequestPermissionsResult(pedido: Int, nomes: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(pedido, nomes, r)
        val sim = r.isNotEmpty() && r.all { it == PackageManager.PERMISSION_GRANTED }
        when (pedido) {
            PEDE_CAMERA -> { val t = tipoCamera; tipoCamera = null; if (sim && t != null) camera(t) else { entregar(null); bloqueada(nomes) } }
            PEDE_WEB -> { val p = pedidoWeb; pedidoWeb = null; if (sim) p?.grant(p.resources) else { p?.deny(); bloqueada(nomes) } }
            PEDE_LOCAL -> { val p = pedidoLocal; pedidoLocal = null; p?.second?.invoke(p.first, r.any { it == PackageManager.PERMISSION_GRANTED }, false) }
        }
    }

    private fun bloqueada(nomes: Array<out String>) {
        if (nomes.isEmpty() || nomes.any { shouldShowRequestPermissionRationale(it) }) return
        AlertDialog.Builder(this).setTitle("Permissão bloqueada").setMessage("Libere a câmera e o microfone nas configurações do aparelho.")
            .setNegativeButton("Agora não", null)
            .setPositiveButton("Abrir") { _, _ -> startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) }.show()
    }

    // ---------- recados do site: salvar, compartilhar e cor da barra ----------
    private fun recado(m: JSONObject, volta: JavaScriptReplyProxy) {
        when (m.optString("t")) {
            "recebidos" -> { volta.postMessage((recebidos ?: JSONObject().put("t", "recebidos").put("arquivos", JSONArray())).toString()); recebidos = null }
            // ícone da tela inicial: a troca acontece quando a pessoa sai, para o Android não fechar o aplicativo no meio do uso
            "icone" -> if (m.optString("n") in ICONES) { getSharedPreferences("looply_icone", MODE_PRIVATE).edit().putString("n", m.optString("n")).apply(); volta.postMessage(JSONObject().put("t", "icone").put("n", m.optString("n")).toString()) }
            "barra" -> WindowCompat.getInsetsController(window, raiz).apply {
                isAppearanceLightStatusBars = !m.optBoolean("escura"); isAppearanceLightNavigationBars = !m.optBoolean("escura")
            }
            "compartilhar" -> startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"; putExtra(Intent.EXTRA_TEXT, listOf(m.optString("texto"), m.optString("url")).filter { it.isNotBlank() }.joinToString("\n"))
            }, null))
            "inicio" -> { baixandoSaida?.close(); baixando = File.createTempFile("salvar", null, cacheDir); baixandoSaida = FileOutputStream(baixando) }
            "parte" -> baixandoSaida?.write(Base64.decode(m.getString("d"), Base64.DEFAULT))
            "fim" -> { baixandoSaida?.close(); baixandoSaida = null; baixando?.let { guardar(it, m.getString("nome"), m.optString("tipo")) }; baixando = null }
        }
    }

    private fun guardar(f: File, nome: String, tipo: String) {
        val limpo = nome.replace(Regex("[^\\w. -]"), "_").takeLast(80)
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                val (onde, pasta) = when {
                    tipo.startsWith("image/") -> MediaStore.Images.Media.EXTERNAL_CONTENT_URI to Environment.DIRECTORY_PICTURES
                    tipo.startsWith("video/") -> MediaStore.Video.Media.EXTERNAL_CONTENT_URI to Environment.DIRECTORY_MOVIES
                    else -> MediaStore.Downloads.EXTERNAL_CONTENT_URI to Environment.DIRECTORY_DOWNLOADS
                }
                val u = contentResolver.insert(onde, ContentValues().apply {
                    put(MediaStore.MediaColumns.DISPLAY_NAME, limpo)
                    if (tipo.isNotBlank()) put(MediaStore.MediaColumns.MIME_TYPE, tipo)
                    put(MediaStore.MediaColumns.RELATIVE_PATH, "$pasta/Looply")
                }) ?: throw IllegalStateException()
                contentResolver.openOutputStream(u)!!.use { s -> f.inputStream().use { it.copyTo(s) } }
            } else {
                val d = File(getExternalFilesDir(null), "Looply").apply { mkdirs() }
                f.copyTo(File(d, limpo), true)
            }
        } finally { f.delete() }
    }

    private fun margens() = web.evaluateJavascript(
        "(function(s){s.setProperty('--st','${topo}px');s.setProperty('--sb','${base}px')})(document.documentElement.style)", null)

    private fun fora(u: Uri) { try { startActivity(Intent(Intent.ACTION_VIEW, u)) } catch (_: Exception) { aviso("Nenhum aplicativo abre este link") } }
    private fun tem(p: String) = checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED
    private fun aviso(t: String) = Toast.makeText(this, t, Toast.LENGTH_LONG).show()

    // sem internet, a tela espera e continua sozinha quando a conexão volta
    private fun semConexao() {
        if (semRede != null || isFinishing) return
        web.visibility = View.INVISIBLE
        semRede = AlertDialog.Builder(this).setTitle("Sem conexão").setMessage("Assim que a internet voltar, o Looply abre.").setCancelable(false)
            .setPositiveButton("Tentar de novo") { _, _ -> deNovo() }.setNegativeButton("Sair") { _, _ -> finish() }.show()
        val rede = getSystemService(ConnectivityManager::class.java)
        esperaRede = object : ConnectivityManager.NetworkCallback() {
            override fun onCapabilitiesChanged(n: Network, c: NetworkCapabilities) {
                if (c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) runOnUiThread { deNovo() }
            }
        }.also { rede.registerDefaultNetworkCallback(it) }
    }
    private fun deNovo() {
        esperaRede?.let { try { getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(it) } catch (_: Exception) {} }
        esperaRede = null
        val aberto = semRede ?: return
        semRede = null
        aberto.dismiss()
        web.loadUrl(INICIO)
    }

    private fun voltar() {
        if (cheia != null) web.webChromeClient?.onHideCustomView()
        else if (web.canGoBack()) web.goBack()
        else moveTaskToBack(true)
    }
    @Deprecated("Usado antes do Android 13")
    override fun onBackPressed() = voltar()

    override fun onSaveInstanceState(s: Bundle) { super.onSaveInstanceState(s); web.saveState(s) }
    override fun onResume() { super.onResume(); web.onResume() }
    override fun onPause() { web.onPause(); super.onPause() }
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) trocarIcone() }

    /** Cada ícone é uma entrada do aplicativo no Android; só a escolhida fica ligada. */
    private fun trocarIcone() {
        val novo = getSharedPreferences("looply_icone", MODE_PRIVATE).getString("n", null) ?: return
        fun peca(n: String) = ComponentName(this, if (n == ICONES[0]) "$packageName.MainActivity" else "$packageName.Icone_" + n.replace('-', '_'))
        val ligado = ICONES.firstOrNull { n -> packageManager.getComponentEnabledSetting(peca(n)).let { it == PackageManager.COMPONENT_ENABLED_STATE_ENABLED || it == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && n == ICONES[0] } }
        if (ligado == novo) return
        packageManager.setComponentEnabledSetting(peca(novo), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
        for (n in ICONES) if (n != novo) packageManager.setComponentEnabledSetting(peca(n), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
    }
    override fun onDestroy() { esperaRede?.let { try { getSystemService(ConnectivityManager::class.java).unregisterNetworkCallback(it) } catch (_: Exception) {} }; semRede?.dismiss(); entregar(null); raiz.removeAllViews(); web.destroy(); super.onDestroy() }

    companion object {
        val ICONES = listOf("original", "original-noite", "tinta", "grafite", "branco", "ouro", "cromo", "arco", "poente", "neon", "aurora", "papel", "caderno", "lacre", "mar", "lua", "cerejeira", "galaxia", "pixel", "quadrinho", "cordel", "delta", "rosa-noite", "palco", "sao-joao", "chuva", "jardim")
        const val ORIGEM = "https://soumoiss.github.io"
        const val INICIO = "$ORIGEM/Looply-Teste/"
        const val VOLTA_ARQUIVO = 1
        const val PEDE_CAMERA = 2
        const val PEDE_WEB = 3
        const val PEDE_LOCAL = 4
    }
}
