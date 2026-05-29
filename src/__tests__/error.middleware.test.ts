import { Request, Response, NextFunction } from 'express';
import { AppError, errorMiddleware } from '../middleware/error.middleware';

jest.mock('../logger', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
  },
}));

const { logger } = jest.requireMock('../logger');

function mockResponse(): Response {
  const res = {} as Response;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('errorMiddleware', () => {
  const req = {} as Request;
  const next = jest.fn() as NextFunction;

  beforeEach(() => jest.clearAllMocks());

  it('handles AppError with correct status and message', () => {
    const res = mockResponse();
    const err = new AppError(404, 'Not found');

    errorMiddleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Not found' });
    expect(logger.error).toHaveBeenCalled();
  });

  it('handles unknown error with 500', () => {
    const res = mockResponse();
    const err = new Error('something broke');

    errorMiddleware(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
    expect(logger.error).toHaveBeenCalledWith(err, 'Unhandled error');
  });
});

describe('AppError', () => {
  it('sets name, statusCode and message', () => {
    const err = new AppError(400, 'Bad request');
    expect(err.name).toBe('AppError');
    expect(err.statusCode).toBe(400);
    expect(err.message).toBe('Bad request');
    expect(err).toBeInstanceOf(Error);
  });
});
