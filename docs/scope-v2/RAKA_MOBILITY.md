# Veículos e mobilidade — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## MOB01 — Vehicle Core
- **Escopo:** Identidade, estado, energia, capacidade, ocupantes, carga, danos e contratos.
- **Relações:** FND02,FND04,FND03.
- **Aceitação específica:** Ciclo de vida e transferência de ocupantes preservam estado e capacidade.
- **Estado:** não verificado.

## MOB02 — Road Vehicles
- **Escopo:** Carros, utilitários, motos, scooters, bicicletas, ônibus, caminhões, carretas e veículos especiais.
- **Relações:** MOB01,URB01.
- **Aceitação específica:** Aderência, suspensão, frenagem, inclinação, buracos e lombadas respondem ao clima.
- **Estado:** não verificado.

## MOB03 — Rail Vehicles
- **Escopo:** Locomotivas a vapor, diesel e elétricas, trens de carga e passageiros, metrô, VLT, bondes e alta velocidade.
- **Relações:** MOB01,URB02.
- **Aceitação específica:** Acoplamento, curvas, rampas, frenagem e blocos coerentes; sem colisões indevidas.
- **Estado:** não verificado.

## MOB04 — Marine Vehicles
- **Escopo:** Barcos, lanchas, veleiros, canoas, caiaques, jet skis, navios, balsas, rebocadores, pesqueiros e submarinos.
- **Relações:** MOB01,NAT03,URB14.
- **Aceitação específica:** Empuxo, calado, correnteza, ondas, encalhe e profundidade coerentes.
- **Estado:** não verificado.

## MOB05 — Aviation
- **Escopo:** Aviões comerciais, particulares, agrícolas e cargueiros, helicópteros, drones, balões e planadores.
- **Relações:** MOB01,URB13,NAT04.
- **Aceitação específica:** Altitude, sustentação, vento, turbulência, decolagem e pouso sem inconsistência espacial.
- **Estado:** não verificado.

## MOB06 — Traffic
- **Escopo:** Rotas, regras, prioridades, sinalização e coordenação multimodal.
- **Relações:** MOB02,URB01,FND03.
- **Aceitação específica:** Respeitar parada, pedestres, semáforos e interdições; congestionamentos sem deadlock permanente.
- **Estado:** não verificado.

## MOB07 — Public Transport
- **Escopo:** Linhas, horários, lotação, tarifas, estações, embarque e transferência.
- **Relações:** MOB06,MOB03,MOB04,MOB05.
- **Aceitação específica:** Pessoa completa percurso multimodal, com espera e capacidade corretas.
- **Estado:** não verificado.

## MOB08 — Logistics
- **Escopo:** Rotas de cargas, capacidade, transferências, armazenagem e última milha.
- **Relações:** MOB01,MOB06,MOB03,MOB04,MOB05.
- **Aceitação específica:** Carga chega ao destino sem duplicação ou perda não contabilizada.
- **Estado:** não verificado.

## MOB09 — Parking
- **Escopo:** Vagas, acesso, manobras, ocupação e reservas.
- **Relações:** MOB02,URB01.
- **Aceitação específica:** Alocação única da vaga e liberação após saída.
- **Estado:** não verificado.

## MOB10 — Fuel & Charging
- **Escopo:** Combustível, baterias, postos, carregadores e consumo.
- **Relações:** MOB01,URB06.
- **Aceitação específica:** Consumo e recarga contabilizados; autonomia altera rota.
- **Estado:** não verificado.

## MOB11 — Vehicle Maintenance
- **Escopo:** Desgaste, falhas, inspeção, oficinas, peças e reparos.
- **Relações:** MOB01,MOB10.
- **Aceitação específica:** Desgaste altera desempenho e manutenção restaura estados previstos.
- **Estado:** não verificado.

## Complemento obrigatório
Aplicar integralmente a especificação RAKA_VEHICLE_SYSTEM.md, incluindo física e critérios de teste específicos para cada modal.
