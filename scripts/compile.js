// Компиляция NoteBoard.sol через solc-js. Результат: artifacts/NoteBoard.json
const fs = require("fs");
const path = require("path");
const solc = require("solc");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "contracts", "NoteBoard.sol"), "utf8");

const input = {
  language: "Solidity",
  sources: { "NoteBoard.sol": { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors || []).filter((e) => e.severity === "error");
if (errors.length) {
  console.error(errors.map((e) => e.formattedMessage).join("\n"));
  process.exit(1);
}

const contract = output.contracts["NoteBoard.sol"].NoteBoard;
const artifact = {
  contractName: "NoteBoard",
  abi: contract.abi,
  bytecode: "0x" + contract.evm.bytecode.object,
};

fs.mkdirSync(path.join(root, "artifacts"), { recursive: true });
fs.writeFileSync(
  path.join(root, "artifacts", "NoteBoard.json"),
  JSON.stringify(artifact, null, 2) + "\n"
);
console.log("Compiled NoteBoard.sol; bytecode size:", (artifact.bytecode.length - 2) / 2, "bytes");
