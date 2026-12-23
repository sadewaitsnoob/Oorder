const { spawn } = require("child_process");
const path = require("path");

const rootDir = path.resolve(__dirname, "..");

function runProcess(name, command, args, cwd, color) {
  const child = spawn(command, args, {
    cwd,
    shell: true,
    stdio: ["inherit", "pipe", "pipe"],
  });

  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;

  child.stdout.on("data", (data) => {
    process.stdout.write(prefix + data.toString().replace(/\n(?!$)/g, "\n" + prefix));
  });

  child.stderr.on("data", (data) => {
    process.stderr.write(prefix + data.toString().replace(/\n(?!$)/g, "\n" + prefix));
  });

  child.on("close", (code) => {
    console.log(`${prefix}exited with code ${code}`);
  });

  return child;
}

console.log("\x1b[36m%s\x1b[0m", "Starting Oorder (Backend + Frontend)...");

const backend = runProcess("Backend", "npm", ["run", "dev"], path.join(rootDir, "backend"), "33"); // Yellow
const frontend = runProcess("Frontend", "npm", ["run", "dev"], path.join(rootDir, "frontend"), "34"); // Blue

function cleanup() {
  console.log("\nShutting down processes...");
  backend.kill();
  frontend.kill();
  process.exit();
}

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
