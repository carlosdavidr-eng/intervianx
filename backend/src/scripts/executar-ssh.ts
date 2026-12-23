import { Client } from "ssh2";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../../.env") });

const sshHost = process.env.SSH_HOST;
const sshPort = parseInt(process.env.SSH_PORT || "22", 10);
const sshUser = process.env.SSH_USER;
const sshPass = process.env.SSH_PASS || "";

async function conectarComSenha(senha: string, comando: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn
      .on("ready", () => {
        conn.exec(comando, (err, stream) => {
          if (err) return reject(err);
          let stdout = "";
          let stderr = "";
          stream
            .on("close", () => {
              conn.end();
              resolve(stdout || stderr);
            })
            .on("data", (data: Buffer) => {
              stdout += data.toString();
            })
            .stderr.on("data", (data: Buffer) => {
              stderr += data.toString();
            });
        });
      })
      .on("error", (err) => {
        reject(err);
      })
      .connect({
        host: sshHost,
        port: sshPort,
        username: sshUser,
        password: senha,
      });
  });
}

async function verificarSSH() {
  if (!sshPass) {
    console.error("❌ Defina a variável SSH_PASS no arquivo .env para executar o teste SSH.");
    return;
  }

  console.log("🔌 Tentando conexão SSH com o servidor da Hostinger...");
  try {
    const resultado = await conectarComSenha(
      sshPass,
      "pwd && ls -la && ls -la domains/ && ls -la domains/intervia.net.br/public_html/ 2>/dev/null"
    );
    console.log("✅ Conexão SSH bem-sucedida!");
    console.log("📄 Saída dos comandos:\n", resultado);
  } catch (e: any) {
    console.log(`❌ Falha na conexão SSH: ${e.message}`);
  }
}

verificarSSH();
