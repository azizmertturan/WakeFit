import tr.wakefit.app.Plan;
import java.time.*;
public class PlanTest {
 public static void main(String[] a){
  ZoneId z=ZoneId.of("Europe/Istanbul");
  int n=0;
  for(int day=0;day<7;day++)for(int mask=0;mask<128;mask++)for(String clock:new String[]{"00:00","07:30","23:59"}){
   ZonedDateTime now=LocalDate.of(2026,12,28).plusDays(day).atTime(7,30).atZone(z);
   long ms=now.toInstant().toEpochMilli();
   long next=Plan.next(clock,mask,ms,z);
   ZonedDateTime actual=Instant.ofEpochMilli(next).atZone(z);
   if(next<=ms||actual.isAfter(now.plusWeeks(1))||!actual.toLocalTime().equals(LocalTime.parse(clock)))throw new AssertionError();
   if(mask>0&&(mask&(1<<(actual.getDayOfWeek().getValue()-1)))==0)throw new AssertionError();
   for(ZonedDateTime t=actual.minusDays(1);t.isAfter(now);t=t.minusDays(1)){
    if(mask==0||(mask&(1<<(t.getDayOfWeek().getValue()-1)))!=0)throw new AssertionError();
   }
   n++;
  }
  System.out.println(n+" OK");
 }
}
