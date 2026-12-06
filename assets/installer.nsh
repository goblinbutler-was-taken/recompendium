!macro customCheckAppRunning
  !ifndef BUILD_UNINSTALLER
    ${If} ${FileExists} "$INSTDIR\portable.txt"
      MessageBox MB_OK "This folder contains a portable copy of Recompendium. Choose a different installation folder." /SD IDOK
      SetErrorLevel 1
      Quit
    ${EndIf}
  !endif

  # The updater starts us just before it quits. Wait for it, without the stock process-kill behavior.
  StrCpy $R6 0
  ${Do}
    !insertmacro nsProcess::FindProcess "${APP_EXECUTABLE_FILENAME}" $R7
    ${If} $R7 == 603
      ${ExitDo}
    ${EndIf}
    ${If} $R6 >= 40
      MessageBox MB_OK "Quit Recompendium from the tray before continuing." /SD IDOK
      SetErrorLevel 1
      Quit
    ${EndIf}
    IntOp $R6 $R6 + 1
    Sleep 250
  ${Loop}
  !insertmacro nsProcess::Unload
!macroend
