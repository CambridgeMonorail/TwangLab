declare module 'vite-plugin-wasm' {
  import type { Plugin } from 'vite';
  
  interface WasmPluginOptions {
    /**
     * WASM files will be imported as modules when this is enabled.
     * @default true
     */
    enableWasmModule?: boolean;
    
    /**
     * Allow imports from same origin.
     * @default true
     */
    sameOrigin?: boolean;
    
    /**
     * Allow imports from remote origins.
     * @default false
     */
    crossOrigin?: boolean;
    
    /**
     * Allow imports from data URLs.
     * @default false
     */
    dataURL?: boolean;
  }
  
  function wasmPlugin(options?: WasmPluginOptions): Plugin;
  
  export default wasmPlugin;
}
