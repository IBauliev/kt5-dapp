// Минимальная конфигурация Hardhat: используется только для локальной тестовой сети (`npm run node`).
// Компиляция и деплой выполняются скриптами из scripts/ (solc-js + ethers).
/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  networks: {
    hardhat: {
      chainId: 31337,
    },
  },
};
