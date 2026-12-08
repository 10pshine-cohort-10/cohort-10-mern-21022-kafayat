import app from "./app";

const PORT: number = Number(process.env.PORT ?? 5000);

app.listen(PORT, (error?: Error): void => {
  if (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }

  console.log(`Server running on port ${PORT}`);
});