Add-Type -AssemblyName System.Windows.Forms
$source = @"
using System;
using System.Windows.Forms;
using System.Runtime.InteropServices;

public class MeredianHotkey : Form {
  private const int MOD_ALT = 0x0001;
  private const int MOD_WIN = 0x0008;
  private const int MOD_NOREPEAT = 0x4000;
  private const int VK_M = 0x4D;
  private const int HOTKEY_ID = 0x4D01;
  private const int WM_HOTKEY = 0x0312;

  [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hWnd, int id, int fsModifiers, int vk);
  [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr hWnd, int id);

  public MeredianHotkey() {
    this.FormBorderStyle = FormBorderStyle.None;
    this.ShowInTaskbar = false;
    this.Opacity = 0;
    this.Size = new System.Drawing.Size(0, 0);
    this.Load += delegate {
      RegisterHotKey(this.Handle, HOTKEY_ID, MOD_ALT | MOD_WIN | MOD_NOREPEAT, VK_M);
      this.Hide();
    };
  }

  protected override void WndProc(ref Message m) {
    if (m.Msg == WM_HOTKEY && m.WParam.ToInt32() == HOTKEY_ID) {
      Console.WriteLine("HOTKEY");
      Console.Out.Flush();
    }
    base.WndProc(ref m);
  }

  protected override void OnFormClosed(FormClosedEventArgs e) {
    UnregisterHotKey(this.Handle, HOTKEY_ID);
    base.OnFormClosed(e);
  }
}
"@
Add-Type -TypeDefinition $source -ReferencedAssemblies System.Windows.Forms,System.Drawing
[System.Windows.Forms.Application]::Run((New-Object MeredianHotkey))
