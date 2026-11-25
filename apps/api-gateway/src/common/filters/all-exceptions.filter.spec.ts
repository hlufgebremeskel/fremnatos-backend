import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let statusMock: jest.Mock;
  let jsonMock: jest.Mock;
  let host: ArgumentsHost;

  beforeEach(() => {
    filter = new AllExceptionsFilter();
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    host = {
      switchToHttp: () => ({
        getResponse: () => ({ status: statusMock }),
        getRequest: () => ({ method: 'POST', url: '/api/auth/login' }),
      }),
    } as unknown as ArgumentsHost;
  });

  it('formats standard HttpException responses cleanly', () => {
    const err = new HttpException(
      { message: ['email must be an email'], error: 'Bad Request' },
      HttpStatus.BAD_REQUEST,
    );
    filter.catch(err, host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        path: '/api/auth/login',
        message: ['email must be an email'],
      }),
    );
  });

  it('maps ECONNREFUSED microservice errors to 503 Service Unavailable', () => {
    filter.catch({ code: 'ECONNREFUSED' }, host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 503,
        message: 'Dependent service is unavailable. Please try again shortly.',
      }),
    );
  });

  it('maps AggregateError containing ECONNREFUSED to 503 Service Unavailable', () => {
    filter.catch({ errors: [{ code: 'ECONNREFUSED' }] }, host);

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.SERVICE_UNAVAILABLE);
  });

  it('extracts nested RPC exception statusCode and message', () => {
    filter.catch(
      {
        message: 'Rpc Exception',
        error: {
          response: {
            statusCode: HttpStatus.CONFLICT,
            message: 'An account with this email already exists',
          },
        },
      },
      host,
    );

    expect(statusMock).toHaveBeenCalledWith(HttpStatus.CONFLICT);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        message: 'An account with this email already exists',
      }),
    );
  });
});
