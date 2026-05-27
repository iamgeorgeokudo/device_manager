# Flask backend contract

Set `VITE_API_BASE_URL` (e.g. `http://localhost:5000/api`) in your env to switch
the frontend from the localStorage mock to your Flask + MySQL backend.
When the variable is missing the UI falls back to the mock so the app stays
usable offline.

All requests except `POST /auth/login` send `Authorization: Bearer <jwt>`.

## Endpoints

| Method | Path                          | Body                                          | Returns                  | Roles |
|--------|-------------------------------|-----------------------------------------------|--------------------------|-------|
| POST   | /auth/login                   | { username, password }                        | { token, user }          | any   |
| POST   | /auth/logout                  | -                                             | 204                      | auth  |
| GET    | /auth/me                      | -                                             | User                     | auth  |
| GET    | /users                        | -                                             | User[]                   | admin+|
| POST   | /users                        | User (without id/createdAt) + { password }    | User                     | superadmin |
| PUT    | /users/:id                    | Partial<User>                                 | User                     | superadmin |
| DELETE | /users/:id                    | -                                             | 204                      | superadmin |
| POST   | /users/:id/password           | { password }                                  | 204                      | admin+|
| POST   | /users/me/password            | { current, next }                             | 204                      | admin+ only (employees cannot rotate own password) |
| GET    | /devices                      | -                                             | Device[]                 | auth  |
| POST   | /devices                      | Device (without id)                           | Device                   | admin+|
| PUT    | /devices/:id                  | Partial<Device>                               | Device                   | admin+|
| DELETE | /devices/:id                  | -                                             | 204                      | superadmin |
| POST   | /devices/:id/assign           | { userId: string \| null }                    | Device                   | admin+|
| GET    | /requisitions                 | scope: own for user, all for admin+           | Requisition[]            | auth  |
| POST   | /requisitions                 | { deviceId, userId, type, message }           | Requisition              | user  |
| PATCH  | /requisitions/:id/status      | { status }                                    | Requisition              | admin+|
| GET    | /activity                     | -                                             | Activity[]               | superadmin |

Backend is responsible for writing audit-trail rows on every privileged
mutation; only `superadmin` can read `/activity`.