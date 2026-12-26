#!/bin/sh
# Front, side and three-quarter pictures of faces in one image: sh tools/faces.sh <out> <ids> [extra query]
I=${2:-daniel,maya,marcus,elena}; U="face-dev.html?mode=cast&ids=$I&cols=4$3"
node tools/shoot.mjs "$U&yaw=5" shots/face/a_front.png "$U&yaw=88" shots/face/a_side.png "$U&yaw=38" shots/face/a_q.png --size=1600x560 --wait=1500 | grep -v saved
python -c "
from PIL import Image
s=Image.new('RGB',(1600,1680));[s.paste(Image.open(f'shots/face/a_{n}.png'),(0,560*i)) for i,n in enumerate(('front','side','q'))];s.save('shots/face/$1.png')"
