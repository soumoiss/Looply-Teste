#!/bin/bash
# repete o robô dos ajustes até acabar o tempo e conta as quedas
fim=$((SECONDS+${SEG:-840})); n=0; while [ $SECONDS -lt $fim ]; do n=$((n+1)); MIN=4 timeout 300 python3 testes/robo/robo.py luna '#/ajustes' volta$n 2>&1 | grep -v "^  sumiu\|^SEM\|^VISUAL" | cut -c1-3000; done; echo "voltas $n"
