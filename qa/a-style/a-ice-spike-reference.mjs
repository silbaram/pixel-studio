// node qa/a-style/a-ice-spike-reference.mjs
// Captured from step=seam (right) before registration. Hash the two raw
// planes in frame/angle order, including invisible RGB and additive light.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sample} from '../../docs/design-system/catalog-model.js';

const approved=[
  [5, 'f3d00edf7b9e20e96f606904999c9a81d3dda59c48801d9416f333876dd916c6'],
  [17,'36e03b6ff44540d8c3b9f8881baba5d08f59f111318e1d46743d146f6427c6b0'],
  [53,'62fb14ab777cd03e15e66f0ea7b7d6f56a9e8d25db8564bddc558b991a245660'],
  [79,'edd0d6717ecf9ab44d20799e1ca6bce18629cedb166c521c2d55de06ac630870']
];
for(const [seed,expected] of approved){
  const study=sample('ice.spikes',seed),digest=createHash('sha256');
  assert.equal(study.length,90);
  for(let n=0;n<study.length;n++)for(let a=0;a<=90;a++){
    const f=study.read(n,a);
    digest.update(f.color).update(f.light);
  }
  assert.equal(digest.digest('hex'),expected,'seed '+seed);
  console.log('PASS',seed,'90 frames x 91 elevations, RGBA and additive light');
}
