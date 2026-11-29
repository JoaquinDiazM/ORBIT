LangString orbitWaitForProgram 1033 "Waiting for Windows to release the ORBIT executable…"
LangString orbitWaitForProgram 1034 "Esperando a que Windows libere el ejecutable de ORBIT…"
LangString orbitProgramUnavailable 1033 "Windows could not access the ORBIT executable (code $0). Close all ORBIT windows and select Retry. If the problem persists, select Cancel."
LangString orbitProgramUnavailable 1034 "Windows no pudo acceder al ejecutable de ORBIT (código $0). Cierra todas las ventanas de ORBIT y pulsa Reintentar. Si persiste, pulsa Cancelar."

; Tauri's default macro asks Restart Manager to close every reported holder.
; Check the access needed by the actual file operation instead.
!macroundef CheckIfAppIsRunning
!macro CheckIfAppIsRunning executablePath productName
  !define OrbitCheckId ${__LINE__}
  Push $0
  Push $R0
  Push $R1

  orbit_retry_${OrbitCheckId}:
  StrCpy $R1 0
  ${Do}
    ; OPEN_EXISTING leaves the file intact. The installer uses GENERIC_WRITE
    ; with FILE_SHARE_READ when extracting the replacement.
    !ifdef ORBIT_UNINSTALLING
      ; Request DELETE as well as GENERIC_WRITE to detect a mapped executable.
      System::Call 'kernel32::CreateFileW(w "${executablePath}", i 0x40010000, i 3, p 0, i 3, i 0x80, p 0) p .R0 ?e'
    !else
      System::Call 'kernel32::CreateFileW(w "${executablePath}", i 0x40000000, i 1, p 0, i 3, i 0x80, p 0) p .R0 ?e'
    !endif
    Pop $0
    ${If} $R0 P<> -1
      System::Call 'kernel32::CloseHandle(p R0)'
      ${ExitDo}
    ${EndIf}
    ${If} $0 == 2 ; ERROR_FILE_NOT_FOUND
    ${OrIf} $0 == 3 ; ERROR_PATH_NOT_FOUND
      ${ExitDo}
    ${EndIf}
    ${If} $R1 >= 80
      ${ExitDo}
    ${EndIf}
    ${If} $R1 == 0
      DetailPrint "$(orbitWaitForProgram)"
    ${EndIf}
    Sleep 250
    IntOp $R1 $R1 + 1
  ${Loop}

  ${If} $R0 P= -1
  ${AndIf} $0 != 2
  ${AndIf} $0 != 3
    DetailPrint "$(orbitProgramUnavailable)"
    MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(orbitProgramUnavailable)" /SD IDCANCEL IDRETRY orbit_retry_${OrbitCheckId}
    SetErrorLevel 1
    Quit
  ${EndIf}
  Pop $R1
  Pop $R0
  Pop $0
  !undef OrbitCheckId
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !define ORBIT_UNINSTALLING
!macroend
