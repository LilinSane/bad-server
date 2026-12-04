import crypto from 'crypto'
import { NextFunction, Request, Response } from 'express'
import { REFRESH_TOKEN } from '../config'
import ForbiddenError from '../errors/forbidden-error'

const COOKIE_NAME = 'csrfToken'
const TOKEN_TTL_MS = 60 * 60 * 1000

const createToken = () => {
    const issuedAt = Date.now().toString()
    const nonce = crypto.randomBytes(32).toString('hex')
    const value = `${issuedAt}.${nonce}`
    const signature = crypto
        .createHmac('sha256', REFRESH_TOKEN.secret)
        .update(value)
        .digest('hex')

    return `${value}.${signature}`
}

const isValidToken = (token: string) => {
    const [issuedAtValue, nonce, signature, ...extra] = token.split('.')
    const issuedAt = Number(issuedAtValue)
    if (
        extra.length > 0 ||
        !Number.isSafeInteger(issuedAt) ||
        !/^[a-f0-9]{64}$/.test(nonce) ||
        !/^[a-f0-9]{64}$/.test(signature) ||
        Date.now() - issuedAt > TOKEN_TTL_MS ||
        issuedAt > Date.now()
    ) {
        return false
    }

    const expectedSignature = crypto
        .createHmac('sha256', REFRESH_TOKEN.secret)
        .update(`${issuedAtValue}.${nonce}`)
        .digest()
    return crypto.timingSafeEqual(
        expectedSignature,
        Buffer.from(signature, 'hex')
    )
}

export const issueCsrfToken = (
    req: Request,
    res: Response
) => {
    const csrfToken =
        typeof req.cookies[COOKIE_NAME] === 'string' &&
        isValidToken(req.cookies[COOKIE_NAME])
            ? req.cookies[COOKIE_NAME]
            : createToken()
    if (csrfToken !== req.cookies[COOKIE_NAME]) {
        res.cookie(COOKIE_NAME, csrfToken, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: TOKEN_TTL_MS,
            path: '/',
        })
    }
    res.set('Cache-Control', 'no-store')
    return res.json({ csrfToken })
}

export const csrfProtection = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next()
    }

    const cookieToken = req.cookies[COOKIE_NAME]
    const requestToken = req.get('X-CSRF-Token')

    if (
        typeof cookieToken !== 'string' ||
        typeof requestToken !== 'string' ||
        cookieToken.length !== requestToken.length ||
        !crypto.timingSafeEqual(
            Buffer.from(cookieToken),
            Buffer.from(requestToken)
        )
    ) {
        return next(new ForbiddenError('Недействительный CSRF-токен'))
    }

    if (!isValidToken(cookieToken)) {
        return next(new ForbiddenError('Недействительный CSRF-токен'))
    }

    return next()
}
