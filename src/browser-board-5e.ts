export const BOARD_CSS = `
#mechanism-board.board{display:block;width:min(100%,max(350px,90dvh));margin:auto}
#mechanism-board.board.enlarged{width:180%}
.board-surface{aspect-ratio:5/3;position:relative;container-type:inline-size;user-select:none;overflow:hidden;border-radius:9px;background:radial-gradient(ellipse at center,#314745,#091819);box-shadow:inset 0 0 0 2px #957440,inset 0 0 36px #0009}
.board-surface svg{display:block;width:100%}
.board-surface text{font:bold 30px var(--font-sans);paint-order:stroke;stroke:#101815;stroke-width:6px;stroke-linejoin:round;text-anchor:middle;dominant-baseline:central}
#mechanism-dialog .board-stop,.board-drop{position:absolute;transform:translate(-50%,-50%);width:13%;aspect-ratio:1;min-height:0;min-width:0;padding:0;display:grid;place-items:center;border:none;background:transparent;touch-action:none;cursor:grab}
.board-drop{border-radius:50%;outline:2px dashed #ffe6a7;outline-offset:-2px}
#mechanism-dialog .board-stop[aria-pressed=true]:disabled{opacity:1}
.board-stop span{display:grid;place-items:center;width:94%;min-height:48%;padding:2%;box-sizing:border-box;background:linear-gradient(#284843,#112827);border-radius:1cqw;box-shadow:0 0 0 1px #d7c29c,0 .4cqw .5cqw #0008;font:bold 2.7cqw/1.04 var(--font-sans);overflow-wrap:anywhere}
.board-stop[aria-pressed=true] span{background:linear-gradient(#ffefbc,#e2ac58);color:#162422;box-shadow:0 0 0 2px #ffdf8a,0 .3cqw 1cqw #000}
.board-stop.candidate span,.board-drop.candidate{outline:3px solid white}
#mechanism-dialog .board-stop:focus-visible{outline-offset:-3px}
.board-reference{max-width:100%;display:block;margin:8px auto}
@media(prefers-reduced-motion:no-preference){.board-confirmed>*{animation:board-reveal .24s backwards}.board-confirmed>*:not(:first-child){animation-delay:.25s}}
@keyframes board-reveal{from{opacity:0}}
`;

export const BOARD_SCRIPT = String.raw`
function boardIllustration(surface,description){
  function svg(parent,tag,attrs={}){
    const node=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
    parent.append(node);
    return node;
  }
  const art=svg(surface,"svg",{viewBox:"0 0 1000 600",role:"img","aria-label":description,"aria-describedby":"mechanism-description"});
  const defs=svg(art,"defs");
  const paints={brass:"#fdc368",iron:"#95b3b8",wood:"#b37443",stone:"#968f82",ink:"#152325",paper:"#fff0c5",red:"#fb7758",blue:"#69cdf3",green:"#80dab1"};
  for(const [name,color] of Object.entries(paints)){
    const gradient=svg(defs,"linearGradient",{id:"material-"+name,x1:0,x2:0,y1:0,y2:1});
    for(const [offset,shade] of [[0,"#fff1ce"],[.1,color],[.5,color],[1,"#142021"]]){
      svg(gradient,"stop",{offset,"stop-color":shade});
    }
  }
  function draw(group,{x,y,width,height,shape,paint,label}){
    const color=paints[paint];
    const style={fill:"url(#material-"+paint+")",stroke:"#101817","stroke-width":3};
    const left=x-width/2,top=y-height/2;
    if(shape==="oval")svg(group,"ellipse",{cx:x,cy:y,rx:width/2,ry:height/2,...style});
    if(shape==="box")svg(group,"rect",{x:left,y:top,width,height,rx:Math.min(10,width/5,height/5),...style});
    if(shape==="line"||shape==="rise")svg(group,"line",{x1:left,x2:left+width,y1:shape==="line"?top:top+height,y2:shape==="line"?top+height:top,stroke:color,"stroke-width":8});
    if(label){
      const caption=svg(group,"text",{x,y,fill:shape==="text"?color:paints.paper});
      caption.textContent=label;
      caption.style.fontSize=Math.min(33,height*.85,width/(label.length*.58))+"px";
    }
  }
  const base=svg(art,"g"),damage=svg(art,"g"),response=svg(art,"g");
  let last;
  return (view,preview)=>{
    base.replaceChildren();
    for(const {control,frames} of view.visual.layers){
      const frame=frames[control?(preview||view.settings)[control]:0];
      if(frame)draw(base,frame);
    }
    if(last!==session.sequence){
      damage.replaceChildren();
      response.replaceChildren();
      response.classList.toggle("board-confirmed",last!==undefined && view.effect.length>0);
      view.damage.forEach(frame=>draw(damage,frame));
      view.effect.forEach(frame=>draw(response,frame));
      last=session.sequence;
    }
    response.style.visibility=preview?"hidden":"visible";
  };
}

function boardPanel(visual){
  const surface=make("div",undefined,"board-surface");
  mechanismBoard.append(surface);
  const draw=boardIllustration(surface,visual.description);
  for(const id of visual.handouts){
    const handout=session.handouts.find(h=>h.id===id);
    if(!handout)continue;
    const reference=make("details");
    const picture=make("img",undefined,"board-reference");
    picture.src=handout.url;
    picture.alt=handout.label;
    picture.onerror=()=>{
      picture.hidden=true;
      element("mechanism-fallback").hidden=false;
      element("mechanism-details").open=true;
    };
    reference.append(make("summary",handout.name),picture);
    mechanismBoard.append(reference);
  }
  function place(parent,node,{x,y}){
    node.style.left=x/10+"%";
    node.style.top=y/6+"%";
    parent.append(node);
    return node;
  }
  const bindings=visual.bindings.map(({name,control,target,stops})=>{
    const group=make("div");
    group.setAttribute("role","group");
    group.setAttribute("aria-label",name||control);
    surface.append(group);
    const drop=target&&place(group,make("div",undefined,"board-drop"),target);
    if(drop){
      drop.setAttribute("role","img");
      drop.setAttribute("aria-label","Place "+control+" here");
    }
    const buttons=stops.map(stop=>{
      const button=place(group,make("button",undefined,"board-stop"),stop);
      button.append(make("span",stop.label));
      button.setAttribute("aria-label",stop.label);
      return button;
    });
    return {control,buttons,drop};
  });
  let current;
  function offered(control,index){
    return current.moves.find(move=>bindings.every(b=>move.settings[b.control]===(b.control===control?index:current.settings[b.control])));
  }
  function over(node,event){
    const box=node.getBoundingClientRect();
    return event && event.clientX>=box.left && event.clientX<box.right && event.clientY>=box.top && event.clientY<box.bottom;
  }
  for(const {control,buttons,drop} of bindings){
    buttons.forEach((button,index)=>{
      button.onclick=event=>{
        // Pointer release is handled by the capture below. Synthetic
        // keyboard and assistive technology clicks have no click count.
        if(!event.detail)sendOperation(offered(control,index)?.target);
      };
      gesture(button,()=>{
        const panel=openMechanism;
        if(button.disabled||panel.aiming)return;
        const revision=session.sequence;
        panel.aiming=true;
        attemptButton.disabled=true;
        const from=current.settings[control];
        function destination(event){
          if(drop)return over(drop,event)||over(button,event)?index:-1;
          if(from===index)return buttons.findIndex(b=>over(b,event));
          return over(button,event)?index:-1;
        }
        let candidate;
        return {
          preview(event){
            const next=destination(event);
            candidate?.classList.remove("candidate");
            const move=offered(control,next);
            candidate=move&&(drop||buttons[next]);
            candidate?.classList.add("candidate");
            draw(current,move?.settings);
          },
          finish(event){
            candidate?.classList.remove("candidate");
            if(panel!==openMechanism)return;
            panel.aiming=false;
            renderMechanism();
            if(event&&revision===session.sequence)sendOperation(offered(control,destination(event))?.target);
          }
        };
      });
    });
  }
  return view=>{
    current=view;
    draw(view);
    for(const {control,buttons} of bindings){
      buttons.forEach((button,index)=>{
        const selected=view.settings[control]===index;
        button.setAttribute("aria-pressed",String(selected));
        button.disabled=acting||view.solved||(!selected&&!offered(control,index));
      });
    }
    const details = view.effect.map(frame => frame.description).filter(Boolean);
    return [view.position, ...details].join(" ");
  };
}
`;
