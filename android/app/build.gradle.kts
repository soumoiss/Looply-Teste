plugins { id("com.android.application") version "9.4.1" }

android {
    namespace = "com.looply.teste"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.looply.teste"
        minSdk = 24
        targetSdk = 36
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0.$versionCode"
    }
    // Chave só do aplicativo de teste: permite instalar uma versão por cima da outra.
    signingConfigs {
        create("teste") {
            storeFile = file("../teste.p12")
            storePassword = "looply-teste"
            keyAlias = "teste"
            keyPassword = "looply-teste"
        }
    }
    buildTypes { getByName("release") { signingConfig = signingConfigs.getByName("teste") } }
    lint { checkReleaseBuilds = false }
}

dependencies {
    implementation("androidx.webkit:webkit:1.15.0")
    implementation("androidx.core:core-ktx:1.16.0")
}
