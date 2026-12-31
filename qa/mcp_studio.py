"""Shared actions for the isolated Studio tabs used by MCP acceptance checks."""


def invite_code(page):
    page.click("#mcp-invite:enabled")
    page.wait_for_selector("#mcp-code:visible")
    return page.input_value("#mcp-code")


def fail_next_draft_write(page):
    """Let the backup succeed, then fail only the next current draft write."""
    page.evaluate("""()=>{
      const real=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(key==='pixel-vfx-studio.layers.v1'){
          Storage.prototype.setItem=real;
          throw new DOMException('QA','QuotaExceededError');
        }
        return real.call(this,key,value);
      };
    }""")
