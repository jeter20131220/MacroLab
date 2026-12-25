import vue from '@vitejs/plugin-vue'
import tailwind from '@tailwindcss/vite'
export default {
  publicDir:false, plugins:[vue(),tailwind()], base:'./',
  build:{outDir:'static/dist',manifest:true,rollupOptions:{input:'frontend/main.js',output:{
    manualChunks(id){
      if(id.includes('/node_modules/zrender/'))return 'zrender'
    }
  }}}
}
