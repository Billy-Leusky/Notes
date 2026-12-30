"""Met un son dans le micro du téléphone simulé, par l'émulateur lui-même : 440 Hz à gauche, 660 Hz à droite, sans interruption.
Le fichier /tmp/micro.relance, dès qu'il change, coupe l'envoi et le recommence (certains Android n'écoutent que ce qui commence micro ouvert)."""
import array, math, os, subprocess, sys, tempfile, time
import grpc, grpc_tools
R=os.environ['ANDROID_HOME']+'/emulator/lib'; T=tempfile.mkdtemp(); sys.path.insert(0,T)
subprocess.run([sys.executable,'-m','grpc_tools.protoc','-I'+R,'-I'+os.path.dirname(grpc_tools.__file__)+'/_proto','--python_out='+T,'--grpc_python_out='+T,'emulator_controller.proto'],check=True)
import emulator_controller_pb2 as pb, emulator_controller_pb2_grpc as pg
son=array.array('h',(int(9000*math.sin(2*math.pi*f*i/48000)) for i in range(48000) for f in (440,660))).tobytes(); fmt=pb.AudioFormat(samplingRate=48000,channels=1,format=1); k=0; dit={}; F='/tmp/micro.relance'
def vu(): return os.path.getmtime(F) if os.path.exists(F) else 0
def envoi():
    global k; v=vu()
    while vu()==v: yield pb.AudioPacket(format=fmt,audio=son[k*1920:(k+1)*1920]); k=(k+1)%100 # 10 ms
while True:
    try: pg.EmulatorControllerStub(grpc.insecure_channel('127.0.0.1:8554')).injectAudio(envoi()); m='fin de l’envoi'
    except grpc.RpcError as e: m='%s %s'%(e.code(),e.details())
    dit[m]=dit.get(m,0)+1
    if dit[m]<4: print(time.strftime('%H:%M:%S'),m,flush=True)
    time.sleep(.3)
