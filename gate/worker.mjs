import login from "./login.html";
import {handle, GateSession} from "./access.mjs";
export {GateSession};
export default {fetch(request,env){return handle(request,env,login)}};
