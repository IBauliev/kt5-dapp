/* NoteBoard dApp: чтение и отправка заметок через ethers.js v6 */
(function () {
  "use strict";

  const cfg = window.DAPP_CONFIG;
  const ABI = [
    "function addNote(string text)",
    "function getNotes() view returns (tuple(address author, string text, uint256 timestamp)[])",
    "function totalNotes() view returns (uint256)",
  ];

  const $ = (id) => document.getElementById(id);
  const statusEl = $("status");
  let readProvider = null;
  let signer = null;
  let account = null;

  function setStatus(message, kind) {
    statusEl.textContent = message;
    statusEl.className = "status" + (kind ? " " + kind : "");
  }

  function shortAddr(address) {
    return address.slice(0, 6) + "…" + address.slice(-4);
  }

  function formatTime(ts) {
    return new Date(Number(ts) * 1000).toLocaleString("ru-RU");
  }

  function renderNotes(notes) {
    const box = $("notes");
    box.innerHTML = "";
    if (!notes || notes.length === 0) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "Заметок пока нет — добавьте первую!";
      box.appendChild(p);
      return;
    }
    // Новые заметки сверху
    for (let i = notes.length - 1; i >= 0; i--) {
      const n = notes[i];
      const item = document.createElement("article");
      item.className = "note";

      const text = document.createElement("div");
      text.className = "note-text";
      text.textContent = n.text;

      const meta = document.createElement("div");
      meta.className = "note-meta";
      const author = document.createElement("span");
      author.textContent = "Автор: " + shortAddr(n.author);
      author.title = n.author;
      const time = document.createElement("span");
      time.textContent = "#" + i + " · " + formatTime(n.timestamp);
      meta.append(author, time);

      item.append(text, meta);
      box.appendChild(item);
    }
  }

  async function loadNotes() {
    try {
      if (!readProvider) readProvider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId);
      // Если подключён кошелёк в той же сети — читаем через него, иначе через публичный RPC
      const reader = signer && signer.provider ? signer.provider : readProvider;
      const board = new ethers.Contract(cfg.contractAddress, ABI, reader);
      const [notes, total] = await Promise.all([board.getNotes(), board.totalNotes()]);
      $("totalNotes").textContent = total.toString();
      renderNotes(notes.map((n) => ({ author: n.author, text: n.text, timestamp: n.timestamp })));
    } catch (err) {
      console.error(err);
      $("notes").innerHTML = '<p class="empty">Не удалось прочитать данные из блокчейна. Проверьте RPC в config.js.</p>';
    }
  }

  async function connectWallet() {
    if (!window.ethereum) {
      setStatus("Кошелёк не найден. Установите MetaMask или другой EVM-кошелёк и обновите страницу.", "err");
      return;
    }
    try {
      setStatus("Запрос доступа к кошельку…");
      let provider = new ethers.BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      let network = await provider.getNetwork();
      if (Number(network.chainId) !== cfg.chainId) {
        setStatus("Переключите кошелёк на сеть с chainId " + cfg.chainId + "…");
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0x" + cfg.chainId.toString(16) }],
        });
        provider = new ethers.BrowserProvider(window.ethereum);
        network = await provider.getNetwork();
        if (Number(network.chainId) !== cfg.chainId) throw new Error("Неверная сеть в кошельке");
      }
      signer = await provider.getSigner();
      account = await signer.getAddress();
      $("connectBtn").textContent = shortAddr(account);
      $("connectBtn").disabled = true;
      $("addBtn").disabled = false;
      setStatus("Кошелёк подключён: " + account, "ok");
      await loadNotes();
    } catch (err) {
      console.error(err);
      setStatus("Ошибка подключения: " + (err.shortMessage || err.message || err), "err");
    }
  }

  async function addNote() {
    const input = $("noteInput");
    const text = input.value.trim();
    if (!text) return setStatus("Введите текст заметки.", "err");
    if (!signer) return setStatus("Сначала подключите кошелёк.", "err");
    try {
      $("addBtn").disabled = true;
      const board = new ethers.Contract(cfg.contractAddress, ABI, signer);
      setStatus("Отправка транзакции… Подтвердите её в кошельке.");
      const tx = await board.addNote(text);
      setStatus("Транзакция отправлена: " + tx.hash + ". Ожидаем подтверждение…");
      await tx.wait();
      input.value = "";
      $("counter").textContent = "0 / 280";
      setStatus("Заметка записана в блокчейн! Транзакция: " + tx.hash, "ok");
      await loadNotes();
    } catch (err) {
      console.error(err);
      setStatus("Ошибка отправки: " + (err.shortMessage || err.reason || err.message || err), "err");
    } finally {
      $("addBtn").disabled = !signer;
    }
  }

  function init() {
    if (!cfg || !cfg.contractAddress) {
      setStatus("Не найден config.js — выполните деплой контракта.", "err");
      return;
    }
    const networkNames = {
      11155111: "Sepolia (тестовая сеть Ethereum)",
      11142220: "Celo Sepolia (тестовая сеть)",
      31337: "Hardhat (локальная тестовая сеть)",
    };
    $("networkBadge").textContent = networkNames[cfg.chainId] || "Сеть chainId " + cfg.chainId;
    $("contractAddr").textContent = cfg.contractAddress;
    if (cfg.explorer) {
      $("contractLink").href = cfg.explorer + "/address/" + cfg.contractAddress;
    } else {
      $("contractLink").removeAttribute("href");
    }

    $("noteInput").addEventListener("input", (e) => {
      $("counter").textContent = e.target.value.length + " / 280";
    });
    $("connectBtn").addEventListener("click", connectWallet);
    $("addBtn").addEventListener("click", addNote);
    $("refreshBtn").addEventListener("click", loadNotes);

    loadNotes();
  }

  init();
})();
