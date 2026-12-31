cd "$(dirname "$0")"
{ echo '/* FlexIQ exercise figure. Skeleton, skin, movement and equipment. Built from tools/fig. */'; cat bodycodec.js engine.js solve.js stage.js api.js; } > ../../public/fig/figure.js
cp ../../public/fig/three.min.js ../../public/fig/body.js ../../public/fig/figure.js .
