// Чтение заметок из задеплоенного контракта: node scripts/read.js [celo|sepolia|local]
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const root = path.join(__dirname, "..");
const artifact = require(path.join(root, "artifacts", "NoteBoard.json"));
const networkName = process.argv[2] || "celo";
const deployment = require(path.join(root, "deployments", `${networkName}.json`));

(async () => {
  const provider = new ethers.JsonRpcProvider(deployment.rpcUrl, deployment.chainId);
  const board = new ethers.Contract(deployment.contractAddress, artifact.abi, provider);
  const total = await board.totalNotes();
  console.log(`Сеть: ${deployment.network} (chainId ${deployment.chainId})`);
  console.log(`Контракт: ${deployment.contractAddress}`);
  console.log(`Всего заметок: ${total}`);
  const notes = await board.getNotes();
  notes.forEach((n, i) => {
    console.log(`#${i} [${new Date(Number(n.timestamp) * 1000).toISOString()}] ${n.author}: ${n.text}`);
  });
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
