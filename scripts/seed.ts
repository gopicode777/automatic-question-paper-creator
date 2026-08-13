/**
 * Optional seed script. Run with `npm run seed` after `npm run prisma:migrate`.
 * Currently a no-op placeholder — add sample exams/templates here if useful
 * for local development.
 */
async function main() {
  console.log("No seed data configured yet. Edit scripts/seed.ts to add some.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
