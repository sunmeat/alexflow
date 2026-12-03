// hls.js publishes the light build without an export entry for its shared declarations.
declare module 'hls.js/light' {
  export { default } from 'hls.js';
}
