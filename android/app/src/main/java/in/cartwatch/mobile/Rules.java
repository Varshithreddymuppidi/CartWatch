package in.cartwatch.mobile;

import java.net.URI;
import java.util.*;
import java.util.regex.*;
import java.math.BigDecimal;
import java.text.NumberFormat;

final class Rules {
    static final String[] TYPES={"Clothing","Footwear","Electronics","Home","Beauty","Other"};
    static final Pattern LINK=Pattern.compile("(?i)https://[^\\s<>\\\"']+");
    static final Pattern ASIN=Pattern.compile("(?i)/(?:dp|gp/product|gp/aw/d)/([a-z0-9]{10})(?:/|$)");
    static String extract(String text) {
        if(text==null||text.length()>16000)return "";
        Matcher m=LINK.matcher(text);
        while(m.find()){
            String s=clean(m.group().replaceFirst("[.,!;)\\]]+$",""));
            if(!s.isEmpty())return s;
        }
        return "";
    }
    static String clean(String input){
        try{
            URI u=URI.create(input.trim());
            if(!"https".equalsIgnoreCase(u.getScheme())||u.getRawUserInfo()!=null||u.getPort()!=-1)return "";
            String h=u.getHost().toLowerCase(Locale.ROOT),p=u.getRawPath();
            if(p.length()>1200||p.contains("..")||p.contains("//")||p.contains("%")||p.length()<2)return "";
            if(h.equals("www.myntra.com")||h.equals("myntra.com")){
                if(p.matches("(?i)/[a-z0-9_+./-]+/[0-9]{5,}/buy/?"))return "https://www.myntra.com"+p.replaceFirst("/$","");
            }
            if(h.equals("www.amazon.in")||h.equals("amazon.in")||h.equals("www.amazon.com")||h.equals("amazon.com")){
                Matcher m=ASIN.matcher(p);
                if(m.find())return "https://www.amazon."+(h.endsWith(".in")?"in":"com")+"/dp/"+m.group(1).toUpperCase(Locale.ROOT);
            }
            if(h.equals("www.flipkart.com")||h.equals("flipkart.com")||(h.equals("dl.flipkart.com")&&p.contains("/p/"))){
                if(!p.matches("(?i)/[a-z0-9_+./-]+/p/[a-z0-9_-]+/?"))return "";
                Matcher pid=Pattern.compile("(?:^|&)pid=([A-Za-z0-9]{3,40})(?:&|$)").matcher(Objects.toString(u.getRawQuery(),""));
                return "https://www.flipkart.com"+p.replaceFirst("/$","")+(pid.find()?"?pid="+pid.group(1):"");
            }
            if(Arrays.asList("amzn.in","amzn.to","a.co","fkrt.it","dl.flipkart.com","myntr.it","myntra.app.link").contains(h)
                    &&p.matches("/(?:d/|s/|a/)?[a-zA-Z0-9_~-]{3,100}/?"))return "https://"+h+p;
        }catch(RuntimeException ignored){}
        return "";
    }
    static String store(String link){
        String h=URI.create(link).getHost();
        if(h.contains("myntr"))return "Myntra";
        if(h.contains("flipkart")||h.equals("fkrt.it"))return "Flipkart";
        return "Amazon";
    }
    static long price(String raw){
        String s=raw.trim().replaceFirst("^₹\\s*","");
        if(!s.matches("(?:[0-9]{1,8}|[0-9]{1,3}(?:,[0-9]{2}){0,2},[0-9]{3})(?:\\.[0-9]{1,2})?"))return 0;
        return new BigDecimal(s.replace(",","")).movePointRight(2).longValueExact();
    }
    static String plain(long p){return BigDecimal.valueOf(p,2).stripTrailingZeros().toPlainString();}
    static String money(long p){return "₹"+NumberFormat.getNumberInstance(new Locale("en","IN")).format(BigDecimal.valueOf(p,2));}
    static String discount(long before,long price){
        if(price<=0||price>=before)return "";
        long tenths=(before-price)*1000/before;
        return tenths==0?"<0.1%":BigDecimal.valueOf(tenths,1).stripTrailingZeros().toPlainString()+"%";
    }
    static boolean alert(boolean enabled,boolean paused,long previous,long current,long target){
        return enabled&&!paused&&previous>0&&current>0&&current<previous&&current<=target;
    }
    static String key(String url,String variant){
        return url+"|"+variant.trim().replaceAll("\\s+"," ").toLowerCase(Locale.ROOT);
    }
}
