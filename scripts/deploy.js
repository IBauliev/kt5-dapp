// Деплой NoteBoard в тестовую сеть или в локальную сеть Hardhat.
// Использование:
//   PRIVATE_KEY=0x... npm run deploy:celo       # Celo Sepolia (бесплатный faucet: faucet.celo.org)
//   PRIVATE_KEY=0x... npm run deploy            # Ethereum Sepolia (RPC можно переопределить SEPOLIA_RPC_URL)
//   npm run deploy:local                         # локальный Hardhat node на http://127.0.0.1:8545
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const root = path.join(__dirname, "..");
const artifact = require(path.join(root, "artifacts", "NoteBoard.json"));

const LOCAL_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // аккаунт #0 Hardhat
const NETWORKS = {
  sepolia: { chainId: 11155111, rpcUrl: process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com", explorer: "https://sepolia.etherscan.io" },
  celo: { chainId: 11142220, rpcUrl: process.env.CELO_SEPOLIA_RPC_URL || "https://forno.celo-sepolia.celo-testnet.org", explorer: "https://celo-sepolia.blockscout.com" },
  local: { chainId: 31337, rpcUrl: process.env.LOCAL_RPC_URL || "http://127.0.0.1:8545", explorer: null },
};

async function main() {
  const isLocal = process.argv.includes("--local");
  const networkName = isLocal ? "local" : process.argv.includes("--celo") ? "celo" : "sepolia";
  const net = NETWORKS[networkName];
  const privateKey = isLocal ? (process.env.LOCAL_PRIVATE_KEY || LOCAL_PRIVATE_KEY) : process.env.PRIVATE_KEY;

  if (!privateKey) {
    console.error("Не задан PRIVATE_KEY. Для локальной сети используйте: npm run deploy:local");
    process.exit(1);
  }
  if (!fs.existsSync(path.join(root, "artifacts", "NoteBoard.json"))) {
    console.error("Сначала выполните: npm run compile");
    process.exit(1);
  }

  // cacheTimeout: -1 — отключаем кэш nonce, чтобы деплой и addNote подряд уходили корректно
  const provider = new ethers.JsonRpcProvider(net.rpcUrl, net.chainId, { cacheTimeout: -1 });
  const wallet = new ethers.Wallet(privateKey, provider);
  const balance = await provider.getBalance(wallet.address);
  console.log(`Сеть: ${networkName} (chainId ${net.chainId}), RPC: ${net.rpcUrl}`);
  console.log(`Деплоер: ${wallet.address}, баланс: ${ethers.formatEther(balance)} (нативный токен сети)`);
  if (balance === 0n) throw new Error("На счету деплоера нет тестовых ETH");

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  const contract = await factory.deploy();
  const deployTx = contract.deploymentTransaction();
  console.log("Транзакция деплоя:", deployTx.hash);
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log("NoteBoard задеплоен по адресу:", address);

  // Первая заметка, чтобы dApp сразу показывала данные из блокчейна
  const seedText = `NoteBoard запущен в сети ${networkName}!`;
  const seedTx = await contract.addNote(seedText);
  const seedReceipt = await seedTx.wait();
  console.log("Первая заметка добавлена, tx:", seedReceipt.hash);

  const deployment = {
    network: networkName,
    chainId: net.chainId,
    rpcUrl: net.rpcUrl,
    explorer: net.explorer,
    contractAddress: address,
    deployer: wallet.address,
    deployTx: deployTx.hash,
    deployedAt: new Date().toISOString(),
  };

  const deploymentsDir = path.join(root, "deployments");
  fs.mkdirSync(deploymentsDir, { recursive: true });
  fs.writeFileSync(path.join(deploymentsDir, `${networkName}.json`), JSON.stringify(deployment, null, 2) + "\n");

  // Конфиг для фронтенда (GitHub Pages)
  const configJs = `// Сгенерировано scripts/deploy.js — не редактируйте вручную\nwindow.DAPP_CONFIG = ${JSON.stringify(deployment, null, 2)};\n`;
  fs.writeFileSync(path.join(root, "config.js"), configJs);

  console.log("Сохранено: deployments/" + networkName + ".json и config.js");
  if (net.explorer) {
    console.log("Контракт в обозревателе:", `${net.explorer}/address/${address}`);
    console.log("Транзакция деплоя:", `${net.explorer}/tx/${deployTx.hash}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
