import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../../.env") });

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2] || process.env.ADMIN_PADRAO_EMAIL || "adm@intervia.net.br";
  const senhaPlana = process.argv[3] || process.env.ADMIN_PADRAO_SENHA;

  if (!senhaPlana) {
    console.error("❌ ERRO DE SEGURANÇA: Nenhuma senha fornecida. Passe a senha via argumento de linha de comando ou defina a variável ADMIN_PADRAO_SENHA no arquivo .env");
    process.exit(1);
  }

  console.log(`\n🔐 Configurando usuário administrador no banco de dados: ${email}`);

  const senhaHash = await bcrypt.hash(senhaPlana, 10);

  const usuario = await prisma.usuario.upsert({
    where: { email },
    update: {
      senha: senhaHash,
      perfil: "admin",
      ativo: true,
    },
    create: {
      nome: "Administrador",
      email,
      senha: senhaHash,
      perfil: "admin",
      ativo: true,
    },
  });

  console.log(`✅ Administrador configurado com sucesso no MySQL!`);
  console.log(`   - ID: ${usuario.id}`);
  console.log(`   - Nome: ${usuario.nome}`);
  console.log(`   - E-mail: ${usuario.email}`);
  console.log(`   - Perfil: ${usuario.perfil}`);
  console.log(`   - Status: ${usuario.ativo ? "Ativo" : "Inativo"}\n`);
}

main()
  .catch((e) => {
    console.error("❌ Erro ao configurar admin:", e.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
