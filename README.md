# Sencor Água

Protótipo acadêmico simulado para demonstrar como poderia funcionar um sistema físico de monitoramento da água. A simulação apresenta as leituras dos sensores e os alertas locais e no painel web.

Projeto da disciplina de Ciência do Ambiente.

## Demonstração

- **Painel web:** [Sencor Água no GitHub Pages](https://eduardo6560.github.io/sencor_agua/)
- **Simulação do dispositivo:** [Abrir projeto no Wokwi](https://wokwi.com/projects/482050945126355969)

Para testar:

1. Abra o painel e a simulação em abas separadas.
2. No Wokwi, inicie a simulação pelo botão **Play**.
3. Deixe os valores estáveis por aproximadamente 30 segundos para formar a linha de base.
4. Ajuste os potenciômetros: o primeiro representa a turbidez, o segundo, o TDS, e o terceiro, o pH. Para provocar uma alteração, aumente rapidamente um dos valores.
5. Quando os limites forem ultrapassados ou ocorrer uma variação brusca, o painel sinaliza a alteração detectada; o ESP32 simulado também aciona o LED, o buzzer e o OLED.

O vídeo de demonstração está no final deste README. Como o projeto usa um broker MQTT público, a comunicação pode ficar indisponível temporariamente.

O painel e o ESP32 usam a base `sentinela-hidrica/sencor_agua`. Se a simulação estiver publicando em outro tópico, o painel não receberá os dados.

## Como funciona

```text
Sensores simulados → ESP32 → LED, buzzer e OLED
                         └→ Wi-Fi → broker MQTT → painel web
```

Na simulação, os potenciômetros representam as entradas de turbidez, TDS e pH. A temperatura é lida por um DS18B20 simulado no Wokwi.

### Parâmetros acompanhados

| Parâmetro | Unidade exibida | Entrada na simulação |
|---|---:|---|
| Turbidez | NTU | Potenciômetro |
| Sólidos dissolvidos (TDS) | ppm | Potenciômetro |
| pH | escala de 0 a 14 | Potenciômetro |
| Temperatura | °C | DS18B20 simulado |

### Lógica de alerta

O ESP32 gera um alerta quando ocorre pelo menos uma destas condições:

1. **Limites configurados:** turbidez acima de 100 NTU, TDS acima de 500 ppm ou pH abaixo de 6,0 ou acima de 9,0. Esses valores são demonstrativos e não representam uma avaliação oficial da qualidade da água.
2. **Variação brusca:** depois de formar uma linha de base com 10 leituras consideradas normais, o ESP32 compara novas leituras com a média e o desvio padrão dessa linha de base. Uma diferença superior a três desvios padrão é sinalizada como anomalia.

A base e os limites são simplificados e precisam ser avaliados antes de qualquer uso em campo.
O alerta indica uma alteração nos parâmetros monitorados; não confirma um despejo nem identifica a presença ou a origem de um poluente.

### Comunicação e painel

O dispositivo publica dados e alertas via MQTT:

nos seguintes tópicos MQTT:

- `sentinela-hidrica/sencor_agua/dados`
- `sentinela-hidrica/sencor_agua/alerta`

O painel exibe as leituras, gráficos recentes, o histórico de alertas e o tempo desde a última atualização. Se ficar mais de 30 segundos sem receber dados, avisa que o dispositivo pode estar offline.

Se o DS18B20 (sensor de temperatura) não for detectado, o ESP32 ignora a leitura de temperatura para a detecção, exibe `--` no OLED e envia `null` no campo `temp_c`. O painel mostra `sensor off`.

## Limitações

- O projeto do Wokwi é uma simulação. Turbidez, TDS e pH são representados por potenciômetros, sem calibração com sensores ou amostras reais.
- O DS18B20 também é simulado; o comportamento apresentado não valida uma instalação física.
- Turbidez, TDS, pH e temperatura não identificam todos os tipos de poluição. Em particular, turbidez não detecta óleo de forma confiável.
- Os limites configurados são demonstrativos e devem ser conferidos com as normas aplicáveis e com o contexto do corpo d'água antes de serem usados em um estudo oficial.
- A localização exibida é fixa e simulada em Curitiba; não há GPS.
- O projeto usa um broker MQTT público, sem autenticação própria. É adequado para demonstração, não para dados privados ou operação crítica.
- O painel não mantém um histórico persistente: os alertas e gráficos são perdidos ao recarregar ou fechar a página.
- Uma implantação em campo exigiria sensores apropriados e calibrados, conectividade adequada ao local, alimentação e proteção física do equipamento.

## Próximos passos

- Testar sensores reais com amostras de referência e documentar a calibração.
- Avaliar sensores complementares para outros contaminantes, como óleo.
- Persistir as leituras em um banco de dados para consultas e relatórios.
- Avaliar conectividade e alimentação para locais sem Wi-Fi, como LoRaWAN ou rede celular.
- Usar um broker MQTT privado com autenticação e controle de acesso em uma implantação real.

## Arquivos

| Arquivo | Descrição |
|---|---|
| `index.html` | Página do painel publicada no GitHub Pages |
| `sencor_agua.css` | Estilos do painel |
| `sencor_agua.js` | Lógica do painel e conexão MQTT |
| [Projeto no Wokwi](https://wokwi.com/projects/482050945126355969) | Firmware e circuito da simulação |

## Vídeo

[![Assistir à demonstração](https://img.youtube.com/vi/napmO3mtCPA/hqdefault.jpg)](https://www.youtube.com/watch?v=napmO3mtCPA)

## Autor

Eduardo Matias Korb
