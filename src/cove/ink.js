// Local pigment only. The world shader lights this surface after it has
// sampled the painting, feather patterns, foliage and the unpainted reverse.
export const coveVertex = `
#ifdef COVE
  attribute vec4 dye,brush;
  varying vec4 pigment,materialUV;
  varying vec2 paintUV;
#endif
`
export const coveInk = `
#ifdef COVE
  varying vec4 pigment,materialUV;
  varying vec2 paintUV;
  uniform sampler2D plumage;
  vec3 coveColor(vec3 n,vec2 coord){
        vec3 original=texture2D(plumage,paintUV).rgb;
        vec2 p=coord;
        vec3 patina=texture2D(grain,p*.67).rgb-.5;
        #ifdef LIGHTWEIGHT
        float detail=1.+.14*patina.g;
        #else
        vec2 fissure=vec2(.482,.546)+vec2(.016,.031)*(abs(fract(p*.93)*2.-1.)-.5);
        vec3 crack=texture2D(plumage,fissure).rgb;
        float detail=clamp(dot(crack,vec3(.353,.46,.106))+.44,.95,1.05);
        #endif
        float coverage=abs(pigment.a);
        vec3 c=mix(pigment.rgb*detail,original,coverage);
        if(materialUV.z>4.5){
          vec3 pat=texture2D(strokes,materialUV.xy).rgb-.5;
          c+=(.18+c)*(.54*pat.b+.17*pat.g+.069*pat.r)*(1.-.62*coverage);
          // Facial marks follow the cranial surface on the occluded side.
          // Keep the portrait in the original paint where the scan is readable.
          if(materialUV.z>5.5){
            vec2 angle=(materialUV.xy-.5)*vec2(6.2831853,3.13531);
            float x=abs(sin(angle.x)*cos(angle.y)), y=sin(angle.y);
            float brow=length(vec2((x-.369)*4.05,(y+.185-.53*(x-.36)*(x-.36))*23.));
            float lid=length(vec2((x-.37)*5.56,(y+.038-.86*(x-.37)*(x-.37))*23.));
            float nose=length(vec2((x-.103)*15.,(y-.237)*36.));
            float lip=length(vec2(x*4.1,(y-.443+.46*x*x+.021*cos(x*23.))*32.));
            float under=length(vec2((x-.362)*5.,(y-.069)*12.));
            float ink=.56*exp(-lid*lid)+.33*exp(-brow*brow)+.37*exp(-nose*nose)+.15*exp(-under*under);
            float bare=(1.-smoothstep(.05,.84,coverage))*smoothstep(.09,.39,cos(angle.x));
            c*=1.-bare*ink;
            c*=1.-vec3(.19,.48,.42)*exp(-lip*lip)*bare;
          }
        }else if(materialUV.z>3.5){
          vec2 st=materialUV.xy;
          float part=st.x+.012*sin(11.*st.y+23.*st.x);
          vec3 fibre=texture2D(strokes,vec2(part*.67,st.y*.71)).rgb-.5;
          float locks=sin(part*183.+fibre.g*.67);
          float glint=pow(max(.0,locks),6.);
          c+=(.23+c)*(.77*fibre.g+.12*locks+.138*fibre.b)*(1.-.62*coverage);
          c+=vec3(.099,.067,.034)*glint*smoothstep(.14,.76,st.y);
        }else if(materialUV.z>2.5){
          float q=materialUV.x,phase=materialUV.y+.135*abs(q)+.045*q*q;
          float root=materialUV.w;
          vec3 stroke=texture2D(strokes,vec2(phase*.43+root,q*.141+root)).rgb-.5;
          float barb=stroke.g*1.36+stroke.b*.55;
          float rib=1.-smoothstep(.013,.056,abs(q));
          float edge=smoothstep(.79,1.,abs(q));
          c*=root*(1.01-.24*edge-.12*materialUV.y+.17*barb);
          c+=vec3(.94,.83,.64)*(.101*rib+.043*barb+.017*q);
          c+=.068*vec3(.12,.49,.56)*smoothstep(.04,.29,c.b-c.r)*max(0.,n.y+.47);
        }else if(materialUV.z>.5){
          vec2 st=materialUV.xy;
          vec3 pigmentDetail=texture2D(strokes,st).rgb-.5;
          float wear=texture2D(strokes,st*2.43).b-.5;
          float feather=materialUV.z<1.5 ? pigmentDetail.r : .22*pigmentDetail.r;
          float hair=materialUV.z<1.5 ? pigmentDetail.g : texture2D(strokes,st*vec2(.33,1.)).g-.5;
          float relief=materialUV.w*(feather*.93+hair*.96+.82*wear+.59*pigmentDetail.b);
          c+= (c+.13)*relief*(1.-coverage*.60);
          c+=vec3(.04,.033,.02)*smoothstep(.16,.28,hair+feather*.45);
        }
        if(pigment.a<0.){
          vec2 tile=vec2(.42,.765)+vec2(.041,.038)*(abs(fract(p*1.58)*2.-1.)-.5);
          float speck=texture2D(plumage,tile).g;
          c *= .68+.83*speck;
          c += vec3(.16,.138,.025)*smoothstep(.37,.48,speck);
          c *= .7+.3*smoothstep(.1,.8,n.y+.48);
          c += vec3(.075,.08,.025)*smoothstep(.37,.45,speck);
        }
        c*= (1.+dot(patina,vec3(.12,.147,.09))*(1.-coverage*.57));
        return c;
  }
#endif
`
