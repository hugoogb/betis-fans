const VERTEX = `attribute vec2 p;varying vec2 u;
void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`

// T: pancarta. t: tiempo. L: cuánto se ha levantado. A: proporción. F: arrugas al levantarse.
// M y V: posición y velocidad del puntero, que empuja la tela.
const FRAGMENT = `precision highp float;varying vec2 u;
uniform sampler2D T;uniform float t,L,A,F;uniform vec3 M;uniform vec2 V;
float alt(vec2 q){
  float b=1.-q.y;float x=q.x*A;
  float w=x*5.2+.55*sin(q.y*2.6+t*.55)+.3*sin(x*2.1-t*.4);
  float h=(.55+.9*b)*sin(w)+.42*sin(x*11.3+q.y*3.1-t*.8+1.3*sin(q.y*1.7+t*.3))*(.35+b);
  h+=.25*sin(q.y*8.-x*3.+t*1.1)*b;
  h+=.16*sin(x*21.-q.y*5.+2.*sin(q.y*3.+t*.5)-t*.9)*(.2+b);
  h*=1.+F*1.6;h+=F*.8*sin(x*17.+q.y*2.);
  vec2 d=(q-M.xy)*vec2(A,1.);float r=dot(d,d);
  h+=M.z*3.2*exp(-r*16.)+dot(V,d)*22.*exp(-r*11.);
  return h;
}
void main(){
  float hem=L*1.32-.08+(L>0.?.022*sin(u.x*A*7.+t*1.3)+.03*sin(u.x*A*2.7-t*.7):0.);
  vec2 q=vec2(u.x,u.y-max(L*1.32-.08,0.)*step(.0001,L));
  float e=.004;float h=alt(q);
  vec2 g=vec2(alt(q+vec2(e/A,0.))-h,alt(q+vec2(0.,e))-h)/e;
  vec2 s=q-g*vec2(.0026/A,.0026);
  vec3 c=texture2D(T,clamp(vec2(s.x,1.-s.y),0.,1.)).rgb;c*=c;
  float luz=.84-g.x*.031+g.y*.024;luz-=max(0.,-h)*.07;
  float brillo=pow(clamp(.5-g.x*.028+g.y*.012,0.,1.),5.);
  float tr=.985+.015*sin(gl_FragCoord.x*1.9)*sin(gl_FragCoord.y*1.9);
  c=c*(.16+1.06/(1.+exp(-(luz-.58)*4.2)))*tr+brillo*.10*vec3(1.,.97,.88);
  c=sqrt(clamp(c,0.,1.));
  float dist=u.y-hem;float a=L>0.?smoothstep(-.001,.0015,dist):1.;
  c*=L>0.?mix(.72,1.,smoothstep(0.,.014,dist)):1.;
  float sombra=L>0.?(1.-a)*.5*exp(dist*9.):0.;
  gl_FragColor=vec4(c*a,a+sombra);
}`

function pancarta(width: number, height: number, font: string) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d')!
  const portrait = width < height
  const stripes = portrait ? 7 : 13
  const stripe = width / stripes
  g.fillStyle = '#fbfdfb'
  g.fillRect(0, 0, width, height)
  g.fillStyle = '#00843d'
  for (let i = 0; i < stripes; i += 2) g.fillRect(i * stripe, 0, stripe + 1, height)

  const lines = portrait ? ['manque', 'pierda'] : ['manquepierda']
  const measured = 200
  g.font = `900 ${measured}px ${font}`
  const widest = Math.max(...lines.map((line) => g.measureText(line).width))
  const size = (measured * width * (portrait ? 0.88 : 0.9)) / widest
  const top = height * (portrait ? 0.09 : 0.1)
  g.fillStyle = '#fbfdfb'
  g.fillRect(0, top, width, size * (portrait ? 1.95 : 1.18))
  g.fillStyle = '#045a2d'
  g.font = `900 ${size}px ${font}`
  g.textAlign = 'center'
  lines.forEach((line, i) => g.fillText(line, width / 2, top + size * 0.84 + i * size * 0.88))
  return canvas
}

function compile(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  for (const [type, text] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

export type Tela = {
  resize: () => void
  // lift va de 0 (bajada) a 1 (levantada del todo).
  draw: (ms: number, lift: number) => void
  point: (x: number, y: number) => void
  dispose: () => void
}

export function createTela(canvas: HTMLCanvasElement, font: string, still: boolean): Tela | null {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false })
  const program = gl && compile(gl)
  if (!gl || !program) return null
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)

  const uniform = (name: string) => gl.getUniformLocation(program, name)
  const [t, L, A, F, M, V] = ['t', 'L', 'A', 'F', 'M', 'V'].map(uniform)
  const wind = { x: 0.7, y: 0.4, push: 0, vx: 0, vy: 0, toX: 0.7, toY: 0.4 }

  return {
    resize() {
      const density = Math.min(devicePixelRatio, innerWidth < 820 ? 1.25 : 1.5)
      canvas.width = canvas.clientWidth * density
      canvas.height = canvas.clientHeight * density
      gl.viewport(0, 0, canvas.width, canvas.height)
      const image = pancarta(canvas.width, canvas.height, font)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    },
    draw(ms, lift) {
      if (!still) {
        const dx = (wind.toX - wind.x) * 0.12
        const dy = (wind.toY - wind.y) * 0.12
        wind.x += dx
        wind.y += dy
        wind.vx += (dx * 30 - wind.vx) * 0.1
        wind.vy += (dy * 30 - wind.vy) * 0.1
        const speed = Math.min(1, Math.hypot(wind.vx, wind.vy) * 1.4)
        wind.push += (speed - wind.push) * 0.06
      }
      gl.uniform1f(t, still ? 2 : ms / 1000)
      gl.uniform1f(L, lift)
      gl.uniform1f(A, canvas.width / canvas.height)
      gl.uniform1f(F, Math.min(1, lift * 1.4))
      gl.uniform3f(M, wind.x, wind.y, wind.push)
      gl.uniform2f(V, wind.vx, wind.vy)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    point(x, y) {
      wind.toX = x
      wind.toY = y
    },
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
