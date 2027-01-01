// Throw this from services to send a clean error to the user, e.g. throw new AppError(409, 'Seat taken')
export class AppError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}