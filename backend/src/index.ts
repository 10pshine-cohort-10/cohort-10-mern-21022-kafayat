import app from "./app";
import pool from "./config/database";

const PORT: number = Number(process.env.PORT ?? 5000);

async function startServer(): Promise<void> {
  try {
    await pool.query("SELECT 1");

    console.log("PostgreSQL connected successfully");

    app.listen(PORT, (error?: Error): void => {
      if (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
      }

      console.log(`Server running on port ${PORT}`);
    });
  } catch (error: unknown) {
    console.error("Failed to initialize application:", error);
    process.exit(1);
  }
}

void startServer();