import { nanoid } from 'nanoid'

/** Generate a unique 6-char room invite code */
export const generateRoomId = () => nanoid(6).toUpperCase()
