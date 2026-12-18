declare global {
  namespace Express {
    interface Request {
      userId?: string;
      authTokenId?: string;
    }
  }
}

export {};
