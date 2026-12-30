// Простой смоук-тест контракта на локальной сети Hardhat (npm run node).
// Запуск: npm test
const assert = require("assert");
const path = require("path");
const { ethers } = require("ethers");

const root = path.join(__dirname, "..");
const artifact = require(path.join(root, "artifacts", "NoteBoard.json"));
const RPC_URL = process.env.LOCAL_RPC_URL || "http://127.0.0.1:8545";

async function expectRevert(promise, reason) {
  try {
    await promise;
  } catch (err) {
    const text = String(err.shortMessage || err.message || err);
    assert(text.includes(reason), `Ожидалась ошибка "${reason}", получено: ${text}`);
    return;
  }
  throw new Error(`Ожидался revert "${reason}", но транзакция прошла`);
}

async function main() {
  // cacheTimeout: -1 — отключаем кэш nonce, чтобы несколько транзакций подряд уходили корректно
  const provider = new ethers.JsonRpcProvider(RPC_URL, undefined, { cacheTimeout: -1 });
  // Аккаунты #0 и #1 локальной сети Hardhat
  const owner = new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider);
  const other = new ethers.Wallet("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", provider);

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, owner);
  const board = await factory.deploy();
  await board.waitForDeployment();
  console.log("Тестовый контракт:", await board.getAddress());

  assert.equal(await board.totalNotes(), 0n, "Изначально заметок нет");

  await (await board.addNote("Привет из теста!")).wait();
  assert.equal(await board.totalNotes(), 1n, "После добавления 1 заметка");
  const first = await board.getNote(0);
  assert.equal(first.author, owner.address, "Автор первой заметки");
  assert.equal(first.text, "Привет из теста!", "Текст первой заметки");

  const otherBoard = board.connect(other);
  await (await otherBoard.addNote("Вторая заметка от другого пользователя")).wait();
  const notes = await board.getNotes();
  assert.equal(notes.length, 2, "getNotes возвращает 2 заметки");
  assert.equal(notes[1].author, other.address, "Автор второй заметки");
  assert.equal(notes[1].text, "Вторая заметка от другого пользователя");

  await expectRevert(board.addNote(""), "Note is empty");
  await expectRevert(board.addNote("x".repeat(281)), "Note is too long");
  await expectRevert(board.getNote(99), "No such note");

  console.log("Все проверки пройдены: деплой, addNote, getNote, getNotes, totalNotes, require-проверки.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
