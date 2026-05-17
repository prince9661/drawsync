// Socket event name constants — single source of truth
export const ROOM = {
  JOIN:   'room:join',
  LEAVE:  'room:leave',
  USERS:  'room:users',
}
export const DRAW = {
  STROKE:  'draw:stroke',
  ERASE:   'draw:erase',
  HISTORY: 'draw:history',
  ERROR:   'draw:error',
}
export const CANVAS = {
  INIT:      'canvas:init',
  CLEAR:     'canvas:clear',
}
export const USER = {
  JOINED: 'user:joined',
  LEFT:   'user:left',
}
export const CURSOR = {
  MOVE:   'cursor:move',
  REMOVE: 'cursor:remove',
}
export const UNDO = {
  ACTION:   'undo:action',
  REJECTED: 'undo:rejected',
}
export const CONFLICT = {
  RESOLVED: 'conflict:resolved',
}
