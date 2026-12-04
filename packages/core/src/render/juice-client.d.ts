// `juice/client` (browser-safe build without web-resource inlining) ships no typings.
declare module 'juice/client' {
  import juice from 'juice';
  export default juice;
}
