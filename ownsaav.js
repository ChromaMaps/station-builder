// StationPartPicker's own SAAV code. Written from how a SAAV and a logger talk to each other, not from Measurand's program.
// For one SAAV with three-axis segments (serial numbers from 200000), an SAA232 and one top unit, so up to 100 m.
// Table and column names are the ones Measurand's software reads. Do not rename them.
//
// What goes over the wire, 38400 baud, 8N1:
//   to the SAA232:   CR to wake it, then 16 x 0xBB, 0xFF, code. Code 0 is off, 8 is higher voltage. It turns itself off after 2 s of silence.
//   to the top unit: 16 x 0xAA, channel, code. Code 10 asks for the firmware, 0 for current, voltage and temperature, 11 wakes the segments.
//   to a segment:    0xFE, code, serial number in 3 bytes, CR. Code 0x54 is one quick reading (15 bytes back), 0x53 is the averaged reading (21 bytes back).
//   to all segments: 0xFE, 0x55, 0, 0, readings / 100, CR starts the averaging. 0xFE, 7, 0xFF, 0xFF, CR keeps them awake.
//   the last byte but one of each answer is a checksum: the low byte of the sum of the data bytes.
import { segments, serials } from './saav.js';
const SAMPLES = 1000;
export const cleanName = n => (n || 'STATION-01').replace(/[*:<>?"|,\r\n]/g, '').slice(0, 63);
export function ownSaav(p, c) {
  const n = segments(c), list = serials(c.serials), errors = [], warnings = [], port = p.L.port;
  if (n < 1) errors.push('The borehole is too short for a SAAV.'); const segs = list.length || n;
  if (segs > 200) errors.push('Over 100 m the SAAV has two top units. This code is for one.');
  if (list.some(x => +x < 200000)) errors.push('Those serial numbers are for an older SAA. This code is for a SAAV, with serial numbers from 200000.');
  if (list.length && list.length !== n) warnings.push(`${list.length} serial numbers, but the depth and stick-up give ${n} segments. The code uses ${list.length}. Check the SAAV or the depth.`);
  if (!list.length) warnings.push('Add the SAAV serial numbers. The code will not compile without them.');
  if (errors.length) return { errors, warnings };
  const constants = `'SAAV
Const SAAV_SEGS = ${segs}
Const SAAV_SAMPLES = ${SAMPLES} 'Readings averaged for each value. Use steps of 100, up to 25500
Const SAAV_TRIES = 2 'Times to try the whole SAAV if segments stop answering
`;
  const variables = `'SAAV results. Measurand's software looks for these names, so do not change them
Public PROGRAM_VERSION_NUM As Float 'The data layout these tables follow
Public AVERAGING(1) As Long, PROJECT_NAME As String * 64, NUMBER_SAAS As Long, NUM_PICS_INDEX(1) As Long
Public SERIAL_NUMS(1,SAAV_SEGS) As Long, NUM_CRC_ERRORS As Long, NUM_COM_ERRORS As Long
Public LOGGER_VOLTAGE As Float, LOGGER_TEMPERATURE As Float, NOT_ENOUGH_POWER As Boolean
Public SAA1_ACC_VALUES(SAAV_SEGS,3) As Float, SAA1_TEMP_VALUES(SAAV_SEGS) As Float
Public SAA1_SAATOP_VOLTAGE As Float, SAA1_SAATOP_CURRENT As Float, SAA1_SAATOP_TEMPERATURE As Float
'SAAV working values
Public SAAV_Missing As Long 'Segments with no good answer in the last reading. Should be 0
Dim SAAV_FirstRun As Boolean, SAAV_Boost As Boolean, SAAV_GaveUp As Boolean
Dim SAAV_In As String * 32, SAAV_Out As String * 40, SAAV_Text As String * 8
Dim SAAV_Fault As Long '0 good, 1 no answer, 2 wrong checksum
Dim SAAV_Firmware(1) As Float, SAAV_Try As Long, SAAV_Start As Long
`;
  const tables = `DataTable(PROJECT_INFO,SAAV_FirstRun,-1)
  Sample(1,PROGRAM_VERSION_NUM,Float)
  Sample(1,AVERAGING(),Long)
  Sample(1,PROJECT_NAME,String)
  Sample(1,NUMBER_SAAS,Long)
  Sample(1,NUM_PICS_INDEX(),Long)
  Sample(SAAV_SEGS,SERIAL_NUMS(),Long)
EndTable
DataTable(SERIAL_ERRORS,True,-1)
  Sample(1,SERIAL_NUMS(1,1),Long)
  Sample(1,NUM_CRC_ERRORS,Long)
  Sample(1,NUM_COM_ERRORS,Long)
EndTable
DataTable(LOGGER_DIAGNOSTICS,True,-1)
  Sample(1,LOGGER_VOLTAGE,Float)
  Sample(1,LOGGER_TEMPERATURE,Float)
  Sample(1,NOT_ENOUGH_POWER,Boolean)
EndTable
DataTable(SAA1_DATA,True,-1)
  Sample(1,SERIAL_NUMS(1,1),Long)
  Sample(SAAV_SEGS*3,SAA1_ACC_VALUES(),Float)
  Sample(SAAV_SEGS,SAA1_TEMP_VALUES(),Float)
EndTable
DataTable(SAA_DIAGNOSTICS,True,-1)
  Sample(1,SERIAL_NUMS(1,1),Long)
  Sample(1,SAA1_SAATOP_VOLTAGE,Float)
  Sample(1,SAA1_SAATOP_CURRENT,Float)
  Sample(1,SAA1_SAATOP_TEMPERATURE,Float)
EndTable
`;
  const subs = `'Send one byte. Going one at a time lets a zero through, which would end a string
Sub SAAV_Byte(Value As Long)
  SAAV_Out = CHR(Value)
  SerialOutBlock(${port},SAAV_Out,1)
EndSub

'Talk to the SAA232 (Sync 187, Unit 255) or the top unit of the SAAV (Sync 170, Unit 0)
Sub SAAV_Signal(Sync As Long, Unit As Long, Code As Long)
  Dim k As Long
  SAAV_Out = ""
  For k = 1 To 16
    SAAV_Out = SAAV_Out + CHR(Sync)
  Next k
  SerialOutBlock(${port},SAAV_Out,16)
  Call SAAV_Byte(Unit)
  Call SAAV_Byte(Code)
EndSub

'Ask one segment for something
Sub SAAV_Ask(Code As Long, Number As Long)
  SerialFlush(${port})
  Call SAAV_Byte(254)
  Call SAAV_Byte(Code)
  Call SAAV_Byte((Number >> 16) AND 255)
  Call SAAV_Byte((Number >> 8) AND 255)
  Call SAAV_Byte(Number AND 255)
  Call SAAV_Byte(13)
EndSub

'Wait up to 1 second for an answer. If CheckFrom is not 0, also check the checksum of bytes CheckFrom to CheckTo
Sub SAAV_Answer(Length As Long, CheckFrom As Long, CheckTo As Long)
  Dim k As Long, Waiting As Long, Sum As Long
  Waiting = SerialInChk(${port})
  For k = 1 To 100
    If Waiting >= Length Then ExitFor
    Delay(0,10,mSec)
    Waiting = SerialInChk(${port})
  Next k
  Delay(0,10,mSec) 'A short rest before the next question
  SAAV_Fault = 1
  If Waiting >= Length Then
    SerialInBlock(${port},SAAV_In,Length)
    SAAV_Fault = 0
    If CheckFrom > 0 Then
      Sum = 0
      For k = CheckFrom To CheckTo
        Sum = Sum + ASCII(SAAV_In(1,1,k))
      Next k
      If (Sum AND 255) <> ASCII(SAAV_In(1,1,CheckTo + 1)) Then SAAV_Fault = 2
    EndIf
  EndIf
EndSub

Sub SAAV_Off()
  Call SAAV_Byte(13)
  SerialFlush(${port})
  Delay(0,25,mSec)
  Call SAAV_Signal(187,255,0)
  Delay(0,300,mSec)
EndSub

'A long cable drops the voltage. Once it was too low, use the higher one from then on
Sub SAAV_HighVoltage()
  If SAAV_Boost Then
    Call SAAV_Byte(13)
    Delay(0,100,mSec)
    Call SAAV_Signal(187,255,8)
    Delay(0,500,mSec)
  EndIf
EndSub

'The SAAV rests in a low power mode. A burst of characters gets it out, then it needs a restart
Sub SAAV_Wake()
  Dim k As Long
  Call SAAV_Off()
  Call SAAV_Byte(13)
  SerialFlush(${port})
  Delay(0,25,mSec)
  SAAV_Out = ""
  For k = 1 To 18
    SAAV_Out = SAAV_Out + "\\n"
  Next k
  For k = 1 To 3
    SerialOutBlock(${port},SAAV_Out,18)
    SerialFlush(${port})
  Next k
  Call SAAV_Off()
EndSub

'Quick readings that are thrown away. The first ones after power up are not good
Sub SAAV_Settle()
  Dim k As Long
  For k = 1 To SAAV_SEGS
    Call SAAV_Ask(84,SERIAL_NUMS(1,k))
    Call SAAV_Answer(15,8,13)
    If SAAV_Fault <> 0 Then ExitFor
  Next k
EndSub

'Voltage, current and temperature at the top of the SAAV
Sub SAAV_Top()
  Dim k As Long, Counts As Long
  Call SAAV_HighVoltage()
  For k = 1 To 2
    Call SAAV_Settle()
    Delay(0,100,mSec)
  Next k
  SerialFlush(${port})
  Call SAAV_Signal(170,0,10)
  Call SAAV_Answer(8,0,0)
  If SAAV_Fault = 0 Then
    SAAV_Text = ""
    For k = 5 To 8
      SAAV_Text = SAAV_Text + CHR(ASCII(SAAV_In(1,1,k)))
    Next k
    SAAV_Firmware(1) = 0
    SplitStr(SAAV_Firmware(),SAAV_Text,"",1,0)
  EndIf
  Delay(0,100,mSec)
  SerialFlush(${port})
  Call SAAV_Signal(170,0,0)
  If SAAV_Firmware(1) > 0.0395 Then
    Call SAAV_Answer(8,1,6)
  Else
    Call SAAV_Answer(6,0,0) 'Old top units send no checksum
  EndIf
  If SAAV_Fault <> 0 Then
    Delay(0,10,Sec) 'Silence turns the SAA232 off, which restarts the SAAV
  Else
    Counts = ASCII(SAAV_In(1,1,1))*256 + ASCII(SAAV_In(1,1,2))
    If Counts = 0 Then
      SAA1_SAATOP_CURRENT = 0
    ElseIf SAAV_Firmware(1) < 0.0295 Then
      SAA1_SAATOP_CURRENT = Counts*0.976
    ElseIf SAAV_Firmware(1) > 0.0595 Then
      SAA1_SAATOP_CURRENT = Counts*1.955 + 6.6
    Else
      SAA1_SAATOP_CURRENT = (Counts + 3.5)*0.884
    EndIf
    SAA1_SAATOP_VOLTAGE = (ASCII(SAAV_In(1,1,3))*256 + ASCII(SAAV_In(1,1,4)))*0.0536
    Counts = ASCII(SAAV_In(1,1,5))*256 + ASCII(SAAV_In(1,1,6))
    If Counts > 32767 Then Counts = Counts - 65536
    SAA1_SAATOP_TEMPERATURE = Floor(Counts/8)*0.0625
    If SAA1_SAATOP_VOLTAGE < 12 Then
      If NOT SAAV_Boost Then
        SAAV_Boost = True
        Call SAAV_HighVoltage()
      EndIf
    EndIf
  EndIf
EndSub

'Segments that are asleep draw almost no current. This wakes them and keeps them awake
Sub SAAV_WakeSegments()
  SAAV_Boost = True
  Call SAAV_HighVoltage()
  Delay(0,500,mSec)
  Call SAAV_Ask(84,SERIAL_NUMS(1,SAAV_SEGS))
  Call SAAV_Answer(15,8,13)
  Delay(0,500,mSec)
  SerialFlush(${port})
  Call SAAV_Signal(170,0,11)
  Delay(0,600,mSec)
  Call SAAV_Ask(84,SERIAL_NUMS(1,SAAV_SEGS))
  Call SAAV_Answer(15,8,13)
  Delay(0,1000,mSec)
  Call SAAV_Byte(254)
  Call SAAV_Byte(7)
  Call SAAV_Byte(255)
  Call SAAV_Byte(255)
  Call SAAV_Byte(13)
  Call SAAV_Byte(13)
  Delay(0,100,mSec)
EndSub

'Start the averaging in all segments, then collect them one by one
Sub SAAV_Collect()
  Dim k As Long, j As Long, b As Long, Sum As Long, InARow As Long
  Call SAAV_HighVoltage()
  For k = 1 To 2 'Warm up. A character each second keeps the SAA232 on
    Call SAAV_Byte(13)
    Delay(0,1,Sec)
  Next k
  Call SAAV_Settle()
  SerialFlush(${port})
  Call SAAV_Byte(254)
  Call SAAV_Byte(85)
  Call SAAV_Byte(0)
  Call SAAV_Byte(0)
  Call SAAV_Byte(Ceiling(SAAV_SAMPLES/100))
  Call SAAV_Byte(13)
  For k = 2 To Ceiling(SAAV_SAMPLES/500) 'The segments take 500 readings a second
    Delay(0,1,Sec)
    Call SAAV_Byte(13)
  Next k
  Delay(0,1500,mSec)
  InARow = 0
  SAAV_Missing = 0
  SAAV_GaveUp = False
  For k = 1 To SAAV_SEGS
    For j = 1 To 2
      Call SAAV_Ask(83,SERIAL_NUMS(1,k))
      Call SAAV_Answer(21,8,19)
      If SAAV_Fault <> 1 Then ExitFor
    Next j
    If SAAV_Fault = 0 Then
      InARow = 0
      For j = 1 To 3
        Sum = 0
        For b = 4 To 7
          Sum = (Sum << 8) OR ASCII(SAAV_In(1,1,4*j + b))
        Next b
        SAA1_ACC_VALUES(k,j) = Sum/SAAV_SAMPLES
      Next j
      SAA1_TEMP_VALUES(k) = ASCII(SAAV_In(1,1,6))*256 + ASCII(SAAV_In(1,1,7))
    Else
      InARow = InARow + 1
      SAAV_Missing = SAAV_Missing + 1
      If SAAV_Fault = 1 Then NUM_COM_ERRORS = NUM_COM_ERRORS + 1
      If SAAV_Fault = 2 Then NUM_CRC_ERRORS = NUM_CRC_ERRORS + 1
      If InARow = 4 Then
        SAAV_GaveUp = True
        ExitFor
      EndIf
    EndIf
  Next k
EndSub

'One full reading of the SAAV. A segment that never answers is stored as 0
Sub SAAV_Read()
  SAA1_ACC_VALUES() = 0
  SAA1_TEMP_VALUES() = 0
  SAA1_SAATOP_VOLTAGE = 0
  SAA1_SAATOP_CURRENT = 0
  SAA1_SAATOP_TEMPERATURE = 0
  SAAV_Missing = SAAV_SEGS
  Battery(LOGGER_VOLTAGE)
  PanelTemp(LOGGER_TEMPERATURE,60)
  NOT_ENOUGH_POWER = False
  If LOGGER_VOLTAGE = NAN Then LOGGER_VOLTAGE = 0
  If LOGGER_VOLTAGE < 10.5 Then NOT_ENOUGH_POWER = True
  If NOT NOT_ENOUGH_POWER Then
    SerialOpen(${port},38400,3,0,105)
    Call SAAV_Wake()
    Call SAAV_Top()
    If SAA1_SAATOP_CURRENT < SAAV_SEGS Then Call SAAV_WakeSegments() 'Under 1 mA for each segment
    For SAAV_Try = 1 To SAAV_TRIES
      Call SAAV_Collect()
      If NOT SAAV_GaveUp Then ExitFor
      Delay(0,10,Sec) 'Silence turns the SAA232 off, which restarts the SAAV
    Next SAAV_Try
    Call SAAV_Off()
    SerialClose(${port})
  EndIf
EndSub
`;
  const store = `Call SAAV_Read()
CallTable PROJECT_INFO
CallTable LOGGER_DIAGNOSTICS
CallTable SAA1_DATA
CallTable SAA_DIAGNOSTICS
CallTable SERIAL_ERRORS
SAAV_FirstRun = False
`;
  const init = `PROJECT_NAME = "${cleanName(c.name)}"
PROGRAM_VERSION_NUM = 4.3
AVERAGING(1) = SAAV_SAMPLES
NUMBER_SAAS = 1
NUM_PICS_INDEX(1) = SAAV_SEGS
SAAV_FirstRun = True
'SAAV serial numbers, one for each segment, in order from Measurand
${list.length ? list.map((x, i) => `SERIAL_NUMS(1,${i + 1}) = ${x}`).join('\n') : `SERIAL_NUMS(1,1) = ADD_THE_SERIAL_NUMBERS`}
'Five readings right away, to check the SAAV while you are at the station
For SAAV_Start = 1 To 5
  Scan(1,Sec,0,1)
${store.replace(/^/gm, '    ').trimEnd()}
    Delay(0,10,Sec) 'Let the SAAV turn off fully before the next one
  NextScan
Next SAAV_Start
`;
  return { constants, variables, tables, subs, init, scan: store, errors, warnings, segs };
}
