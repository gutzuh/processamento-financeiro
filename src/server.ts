import { app, prisma } from "./app";

const port = Number(process.env.PORT ?? 4001);
const server = app.listen(port, () => {
  console.log(`Finance API listening on http://localhost:${port}`);
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
