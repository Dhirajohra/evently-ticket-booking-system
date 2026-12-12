import { app } from "./app.js";

const PORT = Number(process.env.PORT ?? 5000);

app.listen(PORT, () => {
  console.log(
    `Event Ticket Booking API running on port ${PORT}`
  );
});