#!/usr/bin/env node
/*
 Basic seed script placeholder.
 Replace with real database seed logic once a database layer is added.
*/
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

(async () => {
  try {
    // Example: connect to DB using DATABASE_URL if present
    const dbUrl = process.env.DATABASE_URL || 'n/a';
    console.log('Seeding database...');
    console.log(`DATABASE_URL: ${dbUrl}`);

    // TODO: Implement actual seed logic for your ORM/DB (e.g., Prisma, Drizzle, TypeORM)
    // For now, just simulate some work
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Write a small marker file to demonstrate seed executed
    const outDir = path.resolve(process.cwd(), '.seeds');
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
    const marker = path.join(outDir, `seed-run-${Date.now()}.txt`);
    fs.writeFileSync(marker, 'ok');

    console.log('Seed complete.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
})();
