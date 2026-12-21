export const prompts={
  signal:['관측한 접촉 후보로 감속하고 확인된 신호로만 종료합니다.',
    '2차는 접촉 후보에서 기다립니다. 3차는 후보를 최대 6장 추적하며 감속합니다. 연기는 중심 뒤 8px에서 나오고 분리 후 속도를 유지합니다. 도착 예측 연기는 마지막 7장을 미리 아는 선택 실험입니다.'],
  volley:['개선 24장의 2차 기본 합성과 비행 중에만 남은 폭발을 줄이는 안을 봅니다.',
    '왼쪽 기본은 추가 감쇠가 없습니다. 3차는 후속탄이 비행하는 동안 +6~9장에 앞선 폭발을 60%까지 줄입니다. 마지막 탄 도착부터 원래 합성으로 돌아갑니다. 60장과 한 발은 양쪽이 같습니다.'],
  zones:['평면 바닥은 그대로 두고 몸 앞에 보일 얼음·화염의 범위를 나눕니다.',
    '왼쪽은 발밑 한 점으로 앞뒤를 고릅니다. 오른쪽은 화면 높이와 시점으로 깊이를 추정하고 피격광 일부를 앞에 남깁니다. 125·126번 예고와 127번 분리, 오른쪽 유닛을 비교하세요.'],
  jet:['급회전하거나 분출구가 멀리 이동할 때 불길을 잇는 길이와 두께를 제한합니다.',
    '3차는 긴 간격에 불결을 남깁니다. 고정 승인 경로, 분리된 연기·불티와 264번 이후 잔열은 양쪽이 같습니다.'],
  hearth:['모닥불·횃불과 승인 연기를 그대로 재생합니다.',
    '변경 없는 대조입니다. 84번 파이어볼 명중, 108번 번개 폭발, 120번 소화와 남은 연기를 봅니다.'],
  flight:['세 재질의 앞끝과 도착을 같은 기준으로 맞춥니다.',
    '변경 없는 대조입니다. 직선축 18번과 굽이 21번의 완전 교차를 유지합니다. 경로를 벌린 예시는 이전 비교에서만 봅니다.']
};
export const shortcuts={
  signal:[['얼음 28번','frame=28'],['수신 33번','frame=33'],['짧은 취소','distance=60&speed=360&moving=0&result=cancel&frame=6'],
    ['짧은 만료','distance=60&speed=360&moving=0&result=miss&frame=11'],
    ['방출점 오차','distance=60&speed=360&moving=0&layer=smoke&step=drift&frame=10'],
    ['회피','scenario=dodge&frame=15'],['정정','scenario=correct&frame=33'],['유실','scenario=lost&frame=38'],['늦은 명중','scenario=late&frame=36']],
  volley:[['첫 명중','frame=36'],['두 번째 탄','frame=45'],['기존 감쇠','step=old&frame=65'],['마지막 여운','step=last&frame=74'],['초당 2발','rate=2&frame=50'],['단발','life=60&rate=0&frame=70']],
  zones:[['장벽 탑뷰','wall=1&mode=mono&angle=90&frame=125'],['45°','angle=45&wall=1&frame=126'],['파쇄','angle=90&wall=1&frame=127'],['장벽 앞뒤','rank=cross&angle=90&wall=1&frame=125']],
  jet:[['180° 왕복','aim=reverse&frame=75&mode=ink'],['60px 이동','aim=slide&frame=68'],['사선','aim=diagonal&frame=73'],['가장자리','aim=edge&seed=79&backdrop=light&frame=130'],['잔열','aim=edge&frame=278']],
  hearth:[['명중','frame=84'],['번개','frame=118'],['소화 후','frame=138']],
  flight:[['직선 교차','frame=18'],['굽이 교차','route=bend&frame=21']]
};

export function adjust(view,changed,get){
  if(view==='signal'){
    const s=get('scenario'),why=get('result'),delay=get('delay');
    if(changed==='result'||changed==='delay')s.value=changed==='delay'&&delay.value==='8'?'late':'normal';
    if(s.value!=='normal')why.value=s.value==='dodge'?'miss':'auto';
    if(delay.value==='8'&&s.value!=='late')delay.value='4';
    if(s.value==='late')delay.value='8';
    if(s.value==='lost'){
      get('moving').value='0';get('count').value='2';
    }
    for(const k of ['moving','count','delay','cadence','result'])get(k).disabled=s.value==='lost';
    if(s.value==='lost'&&get('smoke').value==='planned')get('smoke').value='reactive';
    get('smoke').querySelector('[value="planned"]').disabled=s.value==='lost';
    get('step').querySelector('[value="drift"]').textContent='대기만 ↔ 방출점 수정';
  }
  if(view==='volley'){
    if(['rate','life'].includes(changed))get('step').value='full';
    else if(get('step').value!=='full'){
      get('life').value='24';
      if(get('rate').value==='0')get('rate').value='3';
    }
  }
}
