# NoteBoard — dApp на смарт-контракте (КТ № 5)

Простейшая децентрализованная доска заметок: любой пользователь может записать короткий текст (до 280 символов) в блокчейн, а все желающие — прочитать заметки. Сервер и обычная база данных не нужны: данные хранятся в Storage смарт-контракта, доступ к ним — через публичный RPC.

**Выполнил:** Баулиев Ибрагим Мусаевич

- **Живая dApp (GitHub Pages):** https://ibauliev.github.io/kt5-dapp/
- **Зеркало live-демо (standalone.html через htmlpreview):** https://htmlpreview.github.io/?https://github.com/IBauliev/kt5-dapp/blob/main/standalone.html
- **Контракт в обозревателе (Celo Sepolia):** https://celo-sepolia.blockscout.com/address/0x4DA0Bd42584879c44d67f6e0Feb7Bb8E78952abB
- **Репозиторий:** https://github.com/IBauliev/kt5-dapp

![Скриншот dApp](screenshots/dapp.png)

---

## 1. Определение проблемы

Нужен простой и открытый сервис, куда можно оставить сообщение/заметку без регистрации на каком-либо сервере и без риска, что владелец сервиса удалит или подменит данные. Блокчейн решает это: после записи в смарт-контракт заметку нельзя незаметно изменить, а прочитать её может кто угодно. В качестве минимального полезного сценария выбрана гостевая доска заметок **NoteBoard**.

## 2. Смарт-контракт

Файл: [`contracts/NoteBoard.sol`](contracts/NoteBoard.sol) (Solidity `^0.8.20`).

```solidity
struct Note { address author; string text; uint256 timestamp; }
function addNote(string calldata text) external;
function getNotes() external view returns (Note[] memory);
function getNote(uint256 id) external view returns (Note memory);
function totalNotes() external view returns (uint256);
event NoteAdded(uint256 indexed id, address indexed author, string text, uint256 timestamp);
```

Что умеет контракт:

| Функция | Назначение |
|---|---|
| `addNote(text)` | добавляет заметку от имени `msg.sender`, записывает автора и время блока, эмитит событие `NoteAdded` |
| `getNotes()` | возвращает массив всех заметок |
| `getNote(id)` | возвращает одну заметку по номеру (с проверкой `id < notes.length`) |
| `totalNotes()` | возвращает количество заметок |

Проверки: текст не пустой (`Note is empty`) и не длиннее 280 байт (`Note is too long`). Комиссию за запись платит автор заметки. В контракте нет владельца, нет возможности вывода средств и нет внешних вызовов — это минимальный контракт-хранилище.

## 3. Пользовательский интерфейс

Файлы в корне репозитория (так GitHub Pages раздаёт их без сборки):

- [`index.html`](index.html) — разметка и стили страницы;
- [`app.js`](app.js) — логика dApp на `ethers.js v6` (подключается с CDN jsDelivr);
- [`config.js`](config.js) — адрес контракта, сеть, RPC и ссылка на обозреватель (генерируется скриптом деплоя).

Возможности интерфейса: показ сети и адреса контракта со ссылкой в обозреватель, счётчик заметок, форма добавления заметки с ограничением 280 символов, список заметок (новые сверху) с автором и временем, кнопка подключения кошелька и кнопка обновления.

## 4. Интеграция контракта с интерфейсом

- **Чтение** работает без кошелька: `ethers.JsonRpcProvider(config.rpcUrl)` → `board.getNotes()` / `board.totalNotes()`.
- **Запись**: по кнопке «Подключить кошелёк» вызывается `window.ethereum` (MetaMask и аналоги), создаётся `ethers.BrowserProvider` → `getSigner()` → `new ethers.Contract(address, abi, signer)` → `board.addNote(text)`. Далее dApp ждёт подтверждения (`tx.wait()`), показывает хэш транзакции и перечитывает список заметок.
- Если кошелёк подключён к другой сети, dApp просит переключиться на `chainId` из конфига.

## 5. Развёртывание в тестовой сети

Контракт развёрнут в тестовой сети **Celo Sepolia** (`chainId 11142220`). Это EVM-совместимая тестовая сеть с бесплатным публичным faucet (https://faucet.celo.org/celo-sepolia), поэтому для деплоя не нужны реальные средства. Использован отдельный тестовый кошелёк, его приватный ключ лежит только в локальном `.env` и в репозиторий не попадает.

| Параметр | Значение |
|---|---|
| Сеть | Celo Sepolia, `chainId 11142220` |
| RPC | `https://forno.celo-sepolia.celo-testnet.org` |
| Адрес контракта | `0x4DA0Bd42584879c44d67f6e0Feb7Bb8E78952abB` |
| Деплоер | `0x4DaEB7347cC4248d2464519167BcbD3F596B4906` |
| Транзакция деплоя | `0x6925c416ff21140bf809a7ebe5ab90bcb02eaec1d85dfb2094c8df6c087ec587` |
| Первая заметка (`addNote`) | `0x1917a1e9a68f2847491a1a2d7764c91dc054fbf5bf09669908b28e8b8791b396` |

Ссылки:

- Контракт: https://celo-sepolia.blockscout.com/address/0x4DA0Bd42584879c44d67f6e0Feb7Bb8E78952abB
- Деплой: https://celo-sepolia.blockscout.com/tx/0x6925c416ff21140bf809a7ebe5ab90bcb02eaec1d85dfb2094c8df6c087ec587
- Первая заметка: https://celo-sepolia.blockscout.com/tx/0x1917a1e9a68f2847491a1a2d7764c91dc054fbf5bf09669908b28e8b8791b396

Проверить данные в блокчейне можно командой:

```bash
npm run read
# Сеть: celo (chainId 11142220)
# Контракт: 0x4DA0Bd42584879c44d67f6e0Feb7Bb8E78952abB
# Всего заметок: 1
# #0 [...] 0x4DaEB7347cC4248d2464519167BcbD3F596B4906: NoteBoard запущен в сети celo!
```

### Как задеплоить самому

Требуется Node.js 18+.

```bash
npm install
npm run compile                       # компиляция contracts/NoteBoard.sol через solc-js

# вариант 1: Celo Sepolia (бесплатные тестовые CELO: https://faucet.celo.org/celo-sepolia)
cp .env.example .env                  # вписать PRIVATE_KEY тестового кошелька
npm run deploy:celo

# вариант 2: Ethereum Sepolia
npm run deploy

# вариант 3: локальная тестовая сеть Hardhat
npm run node                          # в отдельном терминале
npm run test                          # смоук-тесты контракта
npm run deploy:local
```

Скрипт деплоя (`scripts/deploy.js`) компилированный артефакт берёт из `artifacts/NoteBoard.json`, деплоит контракт, добавляет первую заметку, сохраняет данные в `deployments/<сеть>.json` и обновляет `config.js` для фронтенда.

### Локальный запуск интерфейса

```bash
python3 -m http.server 8080
# открыть http://127.0.0.1:8080/
```

Для GitHub Pages в настройках репозитория выбран источник **Deploy from a branch → main → / (root)**; страница собирается из `index.html`, `app.js` и `config.js`.

## Тестирование

`npm test` (при запущенном `npm run node`) проверяет на локальной сети Hardhat:

- деплой контракта и начальное количество заметок;
- `addNote` от двух разных пользователей и событие/данные автора;
- `getNote`, `getNotes`, `totalNotes`;
- срабатывание `require`: пустая заметка, заметка длиннее 280 байт, несуществующий индекс.

Дополнительно вручную проверено: dApp на GitHub Pages читает заметку из Celo Sepolia через публичный RPC; транзакции деплоя и `addNote` подтверждены в сети и видны в обозревателе Blockscout.

## Структура проекта

```
.
├── contracts/NoteBoard.sol    # смарт-контракт
├── scripts/
│   ├── compile.js             # компиляция solc-js → artifacts/NoteBoard.json
│   ├── deploy.js              # деплой в Celo Sepolia / Sepolia / локальную сеть
│   ├── read.js                # чтение заметок из задеплоенного контракта
│   └── test-local.js          # смоук-тесты контракта
├── deployments/               # адреса и хэши транзакций по сетям
├── artifacts/NoteBoard.json   # ABI + байткод (результат компиляции)
├── index.html, app.js, config.js  # фронтенд dApp (GitHub Pages)
├── standalone.html            # тот же фронтенд одним файлом (ethers.js встроен) — запасное зеркало
├── .github/workflows/pages.yml # деплой на GitHub Pages через Actions
├── hardhat.config.js          # конфиг только для локальной тестовой сети
├── screenshots/dapp.png       # скриншот работающей dApp
├── .env.example               # пример переменных окружения
└── package.json
```

## Безопасность и ограничения

- В репозиторий не коммитятся приватные ключи: `.env` в `.gitignore`, в репозитории только `.env.example`. Кошелёк деплоя — одноразовый тестовый, без реальных средств.
- Контракт не хранит и не переводит ETH/CELO, не имеет `selfdestruct`, `delegatecall` и внешних вызовов; единственная изменяющая функция — `addNote` с проверкой длины текста.
- Это учебный минимальный проект: спам-защиты и модерации нет (любой может добавить заметку, платя газ), а лимит 280 байт считается по `bytes`, поэтому кириллица занимает 2 байта на символ.
