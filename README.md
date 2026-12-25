# 졸린 블록

브라우저에서 하는 블록 쌓기 게임입니다. 혼자, 컴퓨터와, 또는 초대 링크로 친구와 대전할 수 있습니다. 계정이 필요 없습니다.

빌드 과정 없이 정적 파일만으로 동작합니다. GitHub Pages에서 `main` 브랜치의 루트를 게시하면 됩니다.

- `index.html`: 졸린 블록
- `jelly/index.html`: 말랑 방울 (연쇄 퍼즐, `/jelly/` 주소)
- `online.js`: 초대 링크로 두 브라우저를 연결합니다. 게임 상태를 링크의 코드로 암호화해 공개 MQTT 중계 서버(Eclipse, EMQX, HiveMQ)로 주고받습니다.
- `mqtt.min.js`: [MQTT.js](https://github.com/mqttjs/MQTT.js) 5.18.1 (MIT)
