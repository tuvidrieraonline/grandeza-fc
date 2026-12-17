/* Globe renderer. WebGL sphere, country atlas and procedural lighting. */
function createPlanetRenderer(canvas,atlas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
 if(!gl)return null;
 const vertex=`attribute vec2 position;varying vec2 screen;void main(){screen=position;gl_Position=vec4(position,0.0,1.0);}`;
 const fragment=`
 precision highp float;
 varying vec2 screen;
 uniform sampler2D atlas;
 uniform vec2 view;
 uniform float zoom;
 uniform float clock;
 const float PI=3.14159265359;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+1.0),f.x),f.y);}
 float fbm(vec2 p){return noise(p)*.5+noise(p*2.03)*.25+noise(p*4.1)*.125+noise(p*8.3)*.0625;}
 void main(){
   vec2 p=screen/(.90*zoom);
   float radius=length(p);
   if(radius>1.14){gl_FragColor=vec4(0.0);return;}
   if(radius>1.0){
     float air=exp(-(radius-1.0)*36.0)*.65;
     vec3 halo=mix(vec3(.02,.30,.65),vec3(.1,.72,.95),clamp(p.y*.5+.7,0.0,1.0));
     gl_FragColor=vec4(halo,air*(1.0-smoothstep(1.08,1.14,radius)));return;
   }
   float z=sqrt(max(0.0,1.0-dot(p,p)));
   float cp=cos(view.y),sp=sin(view.y);
   float latitude=asin(clamp(p.y*cp+z*sp,-1.0,1.0));
   float longitude=view.x+atan(p.x,z*cp-p.y*sp);
   vec2 uv=vec2(fract((longitude+PI)/(2.0*PI)),.5-latitude/PI);
   vec4 map=texture2D(atlas,uv);
   float land=smoothstep(.28,.8,map.a);
   vec3 n=normalize(vec3(p,z));
   vec3 light=normalize(vec3(-.5,.65,1.15));
   float daylight=max(dot(n,light),0.0);
   float edge=pow(1.0-z,3.8);
   float detail=fbm(uv*vec2(460.0,230.0));
   float terrain=fbm(uv*vec2(90.0,45.0));
   vec3 ocean=mix(vec3(.008,.055,.13),vec3(.01,.24,.32),daylight*.9+detail*.13);
   float ripples=noise(uv*vec2(1400.0,700.0)+clock*.006);
   ocean+=vec3(.02,.06,.08)*ripples*.18;
   vec3 ground=map.rgb*(.84+.16*detail);
   ground=mix(ground,ground*vec3(.73,.91,.75),terrain*.20);
   vec3 color=mix(ocean,ground,land)*(.26+.85*daylight);
   float spec=pow(max(dot(reflect(-light,n),vec3(0.0,0.0,1.0)),0.0),70.0);
   color+=vec3(.35,.72,.85)*spec*(1.0-land)*.68;
   float cloud=noise(uv*vec2(19.0,12.0)+vec2(clock*.0007,0.0))*.65+noise(uv*vec2(47.0,24.0))*.35;
   color=mix(color,vec3(.65,.86,.94),smoothstep(.70,.88,cloud)*.10*daylight);
   color=mix(color,vec3(.05,.45,.68),edge*.68);
   color+=vec3(.12,.60,.77)*pow(1.0-z,7.0)*.50;
   color=pow(color,vec3(.91));
   gl_FragColor=vec4(color,1.0);
 }`;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let program;
 try{program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null}catch{return null}
 gl.useProgram(program);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(program,'atlas'),0);
 const v=gl.getUniformLocation(program,'view'),q=gl.getUniformLocation(program,'zoom'),t=gl.getUniformLocation(program,'clock');
 function update(){gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)}
 update();
 return {update,render({lon,lat,zoom,size,time}){if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size}gl.viewport(0,0,size,size);gl.useProgram(program);gl.uniform2f(v,lon*Math.PI/180,lat*Math.PI/180);gl.uniform1f(q,zoom);gl.uniform1f(t,time/1000);gl.drawArrays(gl.TRIANGLES,0,6)}};
}
