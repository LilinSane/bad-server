import { NextFunction, Request, Response } from 'express'
import fs from 'fs'
import path from 'path'

export default function serveStatic(baseDir: string) {
    const resolvedBaseDir = path.resolve(baseDir)

    return (req: Request, res: Response, next: NextFunction) => {
        let requestPath: string
        try {
            requestPath = decodeURIComponent(req.path).replace(/[\\/]/g, path.sep)
        } catch {
            return next()
        }

        const filePath = path.resolve(
            resolvedBaseDir,
            `.${path.sep}${requestPath}`
        )
        const relativePath = path.relative(resolvedBaseDir, filePath)

        if (
            relativePath === '..' ||
            relativePath.startsWith(`..${path.sep}`) ||
            path.isAbsolute(relativePath)
        ) {
            return next()
        }

        fs.realpath(resolvedBaseDir, (baseError, realBaseDir) => {
            if (baseError) {
                return next(baseError)
            }

            fs.realpath(filePath, (fileError, realFilePath) => {
                if (fileError) {
                    return next()
                }

                const realRelativePath = path.relative(realBaseDir, realFilePath)
                if (
                    realRelativePath === '..' ||
                    realRelativePath.startsWith(`..${path.sep}`) ||
                    path.isAbsolute(realRelativePath)
                ) {
                    return next()
                }

                return res.sendFile(realFilePath, (err) => {
                    if (err) {
                        next(err)
                    }
                })
            })
        })
    }
}
