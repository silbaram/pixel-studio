// How the nodes of a work lie on the screen of its editor: where somebody put them, and which groups are folded. No picture, time, order, seed or
// connection depends on it. A work whose nodes were never moved or folded has none, and is the same file as before there were nodes to move.
export const BOARD_SPAN=4000;
const safe=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/;
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);

export function validateBoard(doc){
  if(!Object.hasOwn(doc,'board'))return;
  const {board}=doc,wrong=()=>{throw Error('노드 배치를 확인하세요.');};
  if(doc.scene?.type!=='layers')throw Error('노드 배치는 자유 레이어 작업에만 담을 수 있습니다.');
  if(!plain(board)||!Object.keys(board).length||Object.keys(board).some(key=>!['nodes','folded'].includes(key)))wrong();
  if(Object.hasOwn(board,'nodes')){
    if(!plain(board.nodes)||Object.keys(board.nodes).length>64)wrong();
    for(const [id,at] of Object.entries(board.nodes))
      if(!safe.test(id)||!Array.isArray(at)||at.length!==2||at.some(n=>!Number.isInteger(n)||n<0||n>BOARD_SPAN))wrong();
  }
  if(Object.hasOwn(board,'folded')){
    const {folded}=board;
    if(!Array.isArray(folded)||folded.length>16||new Set(folded).size!==folded.length||folded.some(id=>typeof id!=='string'||!safe.test(id)))wrong();
  }
}
