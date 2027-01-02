import {homesResponse} from './src/homes.mjs';
import original from './src/weekend-worker.mjs';
import {withNetwork} from './shared/site-network/network-directory.mjs';
export default {
  ...original,
  fetch(request,env,ctx) {
    if(new URL(request.url).pathname==='/api/enshu-homes') return homesResponse(request);
    return withNetwork({request,waitUntil:promise=>ctx.waitUntil(promise)},()=>original.fetch(request,env,ctx));
  }
};
