import express, { Application, Request, Response } from "express";

const app: Application = express();

app.get("/", (_req: Request, res: Response): void => {
  res.send("Notes App API is running");
});

export default app;