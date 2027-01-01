#!/bin/bash
# deuxtel.sh <classpath> : deux téléphones et un faux cloud
P=${PORT:-8799}; D=$(cd "$(dirname "$0")" && pwd); node --experimental-strip-types "$D/nuage.mjs" $P 2> >(grep -v Warning >&2) & N=$!; trap "kill $N" EXIT; for i in $(seq 50); do curl -s "localhost:$P/_r2" > /dev/null && break; sleep .1; done
LC_ALL=C.UTF-8 timeout 170 java -Dfile.encoding=UTF-8 -Dhttp.proxyHost= -Dhttp.nonProxyHosts="*" -cp "$1" app.setsnotes.DeuxTel "http://127.0.0.1:$P"
