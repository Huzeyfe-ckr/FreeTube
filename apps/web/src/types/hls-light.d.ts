/** La version allégée de hls.js n'embarque pas ses types : ce sont ceux de la version complète. */
declare module 'hls.js/light' {
  export { default } from 'hls.js';
  export * from 'hls.js';
}
