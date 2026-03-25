const express = require("express");
const AWS = require("aws-sdk");
const cors = require("cors");

const app = express();
app.use(cors());

AWS.config.update({
region: "us-east-1"
});

const cloudwatch = new AWS.CloudWatch();

app.get("/metrics", async (req,res)=>{

const params = {
Namespace: "SOCSecurity",
MetricName: "FailedSSHAttempts",
StartTime: new Date(Date.now() - 3600000),
EndTime: new Date(),
Period: 60,
Statistics:["Sum"]
};

cloudwatch.getMetricStatistics(params,(err,data)=>{

if(err){
res.json({error:err});
}else{
res.json(data.Datapoints);
}

});

});

app.listen(5000,()=>{
console.log("SOC backend running on port 5000");
});
